export const FEEDBACK_CATEGORIES = [
  'Idea',
  'Technical',
  'Design',
  'Presentation',
  'Overall',
];

export const FEEDBACK_PROJECTS = [
  {
    id: 'fp-1',
    title: 'Smart Campus Energy Optimizer',
    teamName: 'Team VoltGrid',
    domain: 'IoT & Embedded Systems',
  },
  {
    id: 'fp-2',
    title: 'MedScan Triage Assistant',
    teamName: 'Team PulseAI',
    domain: 'Artificial Intelligence & ML',
  },
  {
    id: 'fp-3',
    title: 'AgroSense Soil Diagnostics',
    teamName: 'Team TerraNova',
    domain: 'Sustainability & CleanTech',
  },
  {
    id: 'fp-4',
    title: 'SignBridge Live Translator',
    teamName: 'Team AccessTech',
    domain: 'Web & Mobile Development',
  },
  {
    id: 'fp-5',
    title: 'AquaPure Greywater Filter',
    teamName: 'Team HydroLoop',
    domain: 'Hardware & Prototyping',
  },
];

export const INITIAL_PREVIOUS_FEEDBACK = [
  {
    id: 'prev-1',
    projectId: 'fp-1',
    projectTitle: 'Smart Campus Energy Optimizer',
    teamName: 'Team VoltGrid',
    domain: 'IoT & Embedded Systems',
    category: 'Technical',
    rating: 4,
    strengths:
      'Reliable MQTT telemetry pipeline and clean sensor calibration across the pilot lecture halls.',
    improvements:
      'Add local buffering on the microcontroller when campus Wi-Fi temporarily drops.',
    suggestions:
      'Test a 24-hour power outage recovery scenario before the next sprint review.',
    submittedDate: 'Nov 24, 2026',
  },
  {
    id: 'prev-2',
    projectId: 'fp-3',
    projectTitle: 'AgroSense Soil Diagnostics',
    teamName: 'Team TerraNova',
    domain: 'Sustainability & CleanTech',
    category: 'Design',
    rating: 5,
    strengths:
      'Intuitive farmer-facing mobile screens with clear colour-coded NPK recommendations.',
    improvements:
      'Increase contrast on outdoor sunlight screens and simplify soil-type selection labels.',
    suggestions:
      'Include audio playback for regional language advisories during the 10-farm pilot.',
    submittedDate: 'Nov 20, 2026',
  },
  {
    id: 'prev-3',
    projectId: 'fp-2',
    projectTitle: 'MedScan Triage Assistant',
    teamName: 'Team PulseAI',
    domain: 'Artificial Intelligence & ML',
    category: 'Idea',
    rating: 4,
    strengths:
      'Strong problem definition addressing nurse intake bottlenecks in rural clinics.',
    improvements:
      'Clarify edge-case escalation rules when symptom confidence falls below threshold.',
    suggestions:
      'Document clinical validation assumptions in a concise one-page rubric.',
    submittedDate: 'Nov 16, 2026',
  },
];
