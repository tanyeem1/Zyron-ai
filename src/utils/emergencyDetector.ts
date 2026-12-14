export interface EmergencyCheckResult {
  isEmergency: boolean;
  reason?: string;
}

const EMERGENCY_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(chest pain|chest pressure|chest tightness|heart attack|pain.{0,20}(left )?arm|crushing chest)\b/i,
    reason: "Chest pain or pressure can indicate a life-threatening heart emergency.",
  },
  {
    pattern: /\b(can'?t breathe|cannot breathe|difficulty breathing|shortness of breath|trouble breathing|struggling to breathe|gasping|blue lips|choking|not breathing|stopped breathing)\b/i,
    reason: "Severe breathing difficulty or choking requires immediate emergency care.",
  },
  {
    pattern: /\b(stroke|face drooping|slurred speech|sudden numbness|sudden weakness|can'?t move (one|left|right) side|sudden confusion|arm weakness|can'?t speak)\b/i,
    reason: "Sudden facial drooping, weakness, confusion, or speech trouble can be signs of a stroke.",
  },
  {
    pattern: /\b(severe bleeding|heavy bleeding|won'?t stop bleeding|bleeding heavily|coughing up blood|vomiting blood)\b/i,
    reason: "Severe or uncontrolled bleeding needs urgent emergency medical help.",
  },
  {
    pattern: /\b(unconscious|unresponsive|passed out|not waking up|fainted|collapsed|seizure|convulsion|fitting)\b/i,
    reason: "Unconsciousness, fainting, or seizures require immediate emergency assistance.",
  },
  {
    pattern: /\b(anaphylaxis|throat swelling|tongue swelling|lips swelling|severe allergic reaction)\b/i,
    reason: "Swelling of the throat, tongue, or severe allergic reaction is a medical emergency.",
  },
  {
    pattern: /\b(overdose|poisoning|swallowed poison|drank bleach|chemical burn|severe burn|stiff neck.{0,25}fever|fever.{0,25}stiff neck|electrocuted|drowning)\b/i,
    reason: "This situation may be a serious medical emergency requiring immediate care.",
  },
  {
    pattern: /\b(suicid(e|al)|kill myself|end my life|self[- ]harm|want to die)\b/i,
    reason: "If you or someone else is in immediate danger, please reach emergency services right now.",
  },
];

export function detectEmergencySymptoms(text: string): EmergencyCheckResult {
  const cleaned = text.trim();
  if (!cleaned) return { isEmergency: false };

  for (const item of EMERGENCY_PATTERNS) {
    if (item.pattern.test(cleaned)) {
      return { isEmergency: true, reason: item.reason };
    }
  }
  return { isEmergency: false };
}
