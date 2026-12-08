
const { getRecommendations } = require('../services/recommendationService');

exports.getRecommendedEvents = async (req, res) => {
    try {
        const recommendations = await getRecommendations(
            req.user._id,
            6
        );

        res.status(200).json(recommendations);
    } catch (error) {
        console.error('Recommendation error:', error);

        res.status(500).json({
            message: 'Failed to fetch recommendations',
            error: error.message
        });
    }
};
