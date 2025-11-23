export const detectCategoryFromTranscript = (text: string) => {
  const normalized = text.toLowerCase();
  const categoryKeywordMap: Record<string, string[]> = {
    water_supply: ["water", "pani", "jal", "tank", "pipeline", "tap", "supply"],
    electricity: ["bijli", "electric", "power", "light", "transformer"],
    roads: ["road", "sadak", "pothole", "bridge", "highway"],
    drainage: ["drain", "nali", "sewage", "nallah", "flood"],
    health: ["hospital", "health", "doctor", "clinic", "medicine", "aspataal"],
    sanitation: ["clean", "garbage", "kooda", "sanitation", "toilet"],
    animal: ["animal", "pashu", "dog", "cow", "buffalo", "stray"],
    other: [],
  };

  for (const [category, keywords] of Object.entries(categoryKeywordMap)) {
    if (keywords.some((keyword) => normalized.includes(keyword))) {
      return category;
    }
  }

  return "other";
};

export const detectPriorityFromTranscript = (text: string) => {
  const normalized = text.toLowerCase();
  if (/(emergency|turant|immediate|danger|जानलेवा|life|critical)/.test(normalized)) {
    return "high";
  }
  if (/(jaldi|urgent|कुछ दिनों|delay|unsafe|problem)/.test(normalized)) {
    return "medium";
  }
  return "low";
};

export const generateTitleFromTranscript = (text: string) => {
  const firstSentence = text.split(/[.!?\n]/)[0]?.trim();
  if (!firstSentence) return "Voice Complaint";
  return firstSentence.length > 80 ? `${firstSentence.slice(0, 77)}...` : firstSentence;
};
