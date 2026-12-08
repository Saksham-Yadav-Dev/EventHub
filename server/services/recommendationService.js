
const Event = require('../models/Event');
const Booking = require('../models/Bookings');

// Basic text normalization and tokenization
const tokenize = (text = '') => {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 2);
};

// Build a text profile for an event
const getEventText = (event) => {
    return `${event.title} ${event.description} ${event.category} ${event.location}`;
};

// Calculate Jaccard similarity between two token sets
const jaccardSimilarity = (textA, textB) => {
    const setA = new Set(tokenize(textA));
    const setB = new Set(tokenize(textB));

    if (setA.size === 0 || setB.size === 0) return 0;

    const intersection = [...setA].filter(word => setB.has(word)).length;
    const union = new Set([...setA, ...setB]).size;

    return union === 0 ? 0 : intersection / union;
};

exports.getRecommendations = async (userId, limit = 6) => {
    // Fetch user's confirmed bookings
    const bookings = await Booking.find({
        userId,
        status: 'confirmed'
    }).populate('eventId');

    // Extract booked events
    const bookedEvents = bookings
        .map(booking => booking.eventId)
        .filter(Boolean);

    // Events the user has already booked (including pending)
    const allUserBookings = await Booking.find({
        userId,
        status: { $ne: 'cancelled' }
    }).select('eventId');

    const bookedEventIds = new Set(
        allUserBookings.map(booking => booking.eventId.toString())
    );

    // No history: use upcoming popular events as fallback
    const preferenceEvents = bookedEvents;

    // Extract category preferences
    const categoryCounts = {};

    preferenceEvents.forEach(event => {
        const category = event.category?.toLowerCase();
        if (category) {
            categoryCounts[category] =
                (categoryCounts[category] || 0) + 1;
        }
    });

    const maxCategoryCount = Math.max(
        1,
        ...Object.values(categoryCounts)
    );

    // Fetch upcoming available events
    const events = await Event.find({
        date: { $gte: new Date() },
        availableSeats: { $gt: 0 }
    }).lean();

    const candidates = events.filter(
        event => !bookedEventIds.has(event._id.toString())
    );

    // Calculate popularity using booking counts
    const popularityCounts = await Booking.aggregate([
        {
            $match: {
                status: 'confirmed'
            }
        },
        {
            $group: {
                _id: '$eventId',
                count: { $sum: 1 }
            }
        }
    ]);

    const popularityMap = new Map(
        popularityCounts.map(item => [
            item._id.toString(),
            item.count
        ])
    );

    const maxPopularity = Math.max(
        1,
        ...popularityCounts.map(item => item.count)
    );

    // User's average booking price
    const averagePrice = bookedEvents.length
        ? bookedEvents.reduce(
            (sum, event) => sum + (event.ticketPrice || 0), 0
        ) / bookedEvents.length
        : null;

    // Score each candidate
    const recommendations = candidates.map(event => {
        const category = event.category?.toLowerCase() || '';

        const categoryScore = categoryCounts[category]
            ? categoryCounts[category] / maxCategoryCount
            : 0;

        const eventText = getEventText(event);

        const textScore = preferenceEvents.length
            ? Math.max(
                ...preferenceEvents.map(preferredEvent =>
                    jaccardSimilarity(
                        eventText,
                        getEventText(preferredEvent)
                    )
                )
            )
            : 0;

        const popularityScore =
            (popularityMap.get(event._id.toString()) || 0)
            / maxPopularity;

        // If user has booking history, use price preference.
        // Otherwise, price score stays neutral.
        let priceScore = 0.5;

        if (averagePrice !== null) {
            const difference = Math.abs(
                (event.ticketPrice || 0) - averagePrice
            );

            priceScore = 1 / (1 + difference / 500);
        }

        const score = (
            categoryScore * 0.40 +
            textScore * 0.35 +
            popularityScore * 0.15 +
            priceScore * 0.10
        );

        return {
            ...event,
            recommendationScore: Number(score.toFixed(4))
        };
    });

    // Sort highest score first
    recommendations.sort(
        (a, b) => b.recommendationScore - a.recommendationScore
    );

    return recommendations.slice(0, limit);
};
