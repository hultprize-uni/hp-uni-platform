export type DeliveryStatus = "received" | "missing";
export type EvaluationStatus = "pending" | "in-progress" | "completed";

/** Escala de calificación de cada criterio, de 1 a 5, con el nombre que ve el jurado. */
export const SCORE_SCALE = [
  { value: 1, label: "Insuficiente" },
  { value: 2, label: "En desarrollo" },
  { value: 3, label: "Adecuado" },
  { value: 4, label: "Sólido" },
  { value: 5, label: "Excepcional" },
] as const;

export const MAX_SCORE = SCORE_SCALE[SCORE_SCALE.length - 1].value;

export const evaluationRubric = [
  {
    id: "team",
    category: "Equipo",
    question: "¿El equipo tiene la experiencia, el compromiso y la diversidad para llevar la idea adelante?",
    weight: 25,
  },
  {
    id: "idea",
    category: "Idea",
    question: "¿La solución es innovadora y responde a un problema real y validado?",
    weight: 25,
  },
  {
    id: "impact",
    category: "Impacto",
    question: "¿Cuánto mejora la vida de las personas y se alinea con los ODS?",
    weight: 25,
  },
  {
    id: "feasibility",
    category: "Viabilidad",
    question: "¿El modelo de negocio es sostenible y escalable?",
    weight: 25,
  },
] as const;

export type CriterionAnswer = {
  criterionId: string;
  weight: number;
  score: number | null;
  feedback: string;
};

export type EvaluationDraft = {
  teamId: string;
  answers: CriterionAnswer[];
  updatedAt: string;
};

export type EvaluationSubmission = EvaluationDraft & {
  submittedAt: string;
};

export type AssignedTeam = {
  id: string;
  name: string;
  project: string;
  category: string;
  members: number;
  evaluationStatus: EvaluationStatus;
  proposalStatus: DeliveryStatus;
  pitchStatus: DeliveryStatus;
};

export const assignedTeams: AssignedTeam[] = [
  {
    id: "bio-circular",
    name: "BioCircular",
    project: "Empaques compostables a partir de residuos agricolas.",
    category: "Clima y sostenibilidad",
    members: 4,
    evaluationStatus: "pending",
    proposalStatus: "received",
    pitchStatus: "received",
  },
  {
    id: "aqua-sensor",
    name: "AquaSensor",
    project: "Monitoreo de calidad de agua para comunidades rurales.",
    category: "Agua y saneamiento",
    members: 3,
    evaluationStatus: "in-progress",
    proposalStatus: "received",
    pitchStatus: "received",
  },
  {
    id: "nexo-salud",
    name: "Nexo Salud",
    project: "Orientacion preventiva en salud mediante herramientas digitales.",
    category: "Salud y bienestar",
    members: 5,
    evaluationStatus: "completed",
    proposalStatus: "received",
    pitchStatus: "received",
  },
  {
    id: "raiz-urbana",
    name: "Raiz Urbana",
    project: "Huertos modulares para espacios urbanos de baja disponibilidad.",
    category: "Seguridad alimentaria",
    members: 3,
    evaluationStatus: "pending",
    proposalStatus: "received",
    pitchStatus: "missing",
  },
];
