import { startCase } from 'lodash';
import { marked } from 'marked';
import mongoose from 'mongoose';
import z from 'zod';
import Agent_Evaluator from '../models/agent_evaluator.model';
import Agent_Softskill from '../models/agent_softskill.model';
import Scenario, { ScenarioTypeLean } from '../models/scenario.model';
import Simulation, {
  SimulationTypeLean
} from '../models/simulation.model';
import { SurveyTypeLean } from '../models/survey.model';
import { TranscriptTypeLean } from '../models/transcript.model';
import { UserTypeLean } from '../models/user.model';

const SoftSkillSchema = z.enum([
  'Preparation',
  'Opening',
  'Needs Assessment',
  'Presentation',
  'Handling Objections',
  'Interpersonal'
]);
const RubricLevelSchema = z.enum([
  'Excellent',
  'Good',
  'Needs Improvement',
  'Serious Problem'
]);

/** `<raw_skill>: <score>/<total>` */
const RawSkillRegex =
  /^(?<raw_skill>.*?): (?<score>\d*?)\/(?<total>\d*)$/;
const RawSkillRegexSchema = z.object({
  raw_skill: z.string(),
  score: z.coerce.number(),
  total: z.coerce.number()
});

type SoftSkill = z.infer<typeof SoftSkillSchema>;
type RubricLevel = z.infer<typeof RubricLevelSchema>;
type Rubric = string;

type SoftSkillRatingRubric = {
  name: string;
  description: string;
  score: {
    level: string;
    description: string;
  };
};
type SoftSkillRating = {
  skill: string;
  score: number;
  total: number;
  description: string;
  rubrics: SoftSkillRatingRubric[];
};
type SoftSkillsData = {
  summary: string;
  ratings: SoftSkillRating[];
};

export type SimulationTypeLeanSmall = Pick<
  SimulationTypeLean,
  '_id' | 'started_at' | 'ended_at'
>;

export type LearnerSimulationResults = {
  simulation: SimulationTypeLean;
  scenario: ScenarioTypeLean;
  nextScenario: ScenarioTypeLean | null;

  allAttempts: SimulationTypeLeanSmall[];
  previousAttempt: SimulationTypeLeanSmall | undefined;
  nextAttempt: SimulationTypeLeanSmall | undefined;

  score: number;
  isCompetent: boolean;
  percentile: number;

  softSkills: SoftSkillsData | null;
  transcripts: TranscriptTypeLean[];

  hasPendingRequest: boolean;
  tips: string[];
};
export type AdminSimulationResults = {
  simulation: SimulationTypeLean;
  scenario: ScenarioTypeLean;
  learner: Pick<
    UserTypeLean,
    '_id' | 'fullname' | 'email' | 'user_type'
  >;

  allAttempts: SimulationTypeLeanSmall[];
  previousAttempt: SimulationTypeLeanSmall | undefined;
  nextAttempt: SimulationTypeLeanSmall | undefined;

  score: number;
  isCompetent: boolean;
  percentile: number;

  softSkills: SoftSkillsData | null;
  transcripts: TranscriptTypeLean[];

  survey: SurveyTypeLean | null;
};

type ScenarioStatus = {
  scenario: ScenarioTypeLean;
  isFinished: boolean;
};

const SoftSkillRubricDescription: Record<
  string,
  Record<Rubric, string>
> = {
  Preparation: {
    'Product Knowledge':
      'Shows deep understanding of the product/service being sold',
    'Goal Setting': 'Clearly defines objectives for the sales call',
    'Professional Introduction':
      'Makes a positive first impression through a professional and courteous introduction'
  },
  Opening: {
    'Agenda Setting':
      'Clearly outlines the purpose and structure of the meeting',
    Engagement:
      'Quickly engages the prospect and captures their interest',
    'Questioning Skills':
      "Asks open-ended, probing questions to uncover the client's needs"
  },
  'Needs Assessment': {
    'Active Listening':
      "Demonstrates attentive listening by summarizing and reflecting back client's input",
    Empathy:
      "Shows understanding and empathy for the client's situation",
    'Tailored Solutions':
      "Presents solutions tailored to the client's needs"
  },
  Presentation: {
    'Value Proposition':
      'Clearly communicates the value proposition and benefits',
    'Clarity and Conciseness':
      'Explains concepts clearly and concisely',
    Anticipation:
      'Anticipates common objections and prepares responses in advance'
  },
  'Handling Objections': {
    'Response to Objections':
      'Effectively addresses and overcomes objections',
    Reframing: 'Reframes objections in positive light',
    'Closing Techniques':
      'Uses appropriate closing techniques to move toward a decision'
  },
  Interpersonal: {
    Confidence: 'Displays confidence without being overbearing',
    Adaptability: "Adjusts approach based on client's responses",
    'Verbal Communication': 'Speaks clearly and effectively',
    Persuasiveness: 'Persuasively presents arguments'
  }
} satisfies Record<SoftSkill, Record<Rubric, string>>;

const SoftSkillRubricLevelDescription: Record<
  string,
  Record<Rubric, Record<RubricLevel, string>>
> = {
  Preparation: {
    'Product Knowledge': {
      Excellent:
        'Can answer detailed questions, demonstrate product benefits specific to client needs',
      Good: 'Can describe product features and general benefits',
      'Needs Improvement':
        'Understands basic features but struggles to connect them to client needs',
      'Serious Problem':
        'Fails to demonstrate basic product knowledge, unable to answer client questions'
    },
    'Goal Setting': {
      Excellent:
        'Sets specific, measurable goals for the meeting (e.g., secure a follow-up meeting, identify decision-maker)',
      Good: "Has general objectives (e.g., introduce product, learn about client's needs)",
      'Needs Improvement':
        'Sets vague or non-specific goals (e.g., "have a good meeting")',
      'Serious Problem':
        'No clear objectives, meeting is unstructured and aimless'
    },
    'Professional Introduction': {
      Excellent:
        'Warm, friendly greeting, introduces self and company clearly, establishes immediate rapport',
      Good: 'Professional and polite introduction, provides clear context',
      'Needs Improvement':
        'Intro is somewhat awkward or mechanical, does not establish strong connection',
      'Serious Problem':
        'Unprofessional or disorganized introduction, fails to make a positive impression'
    }
  },
  Opening: {
    'Agenda Setting': {
      Excellent:
        'Provides a deatiled agenda, explains each part and its importance',
      Good: 'Outlines the main points to be covered',
      'Needs Improvement':
        'Mentions agenda briefly, some parts unclear or missing',
      'Serious Problem':
        'No clear agenda, meeting lacks structure and direction'
    },
    Engagement: {
      Excellent:
        "Uses engaging opening questions, relates to client's business, maintains high energy",
      Good: "Asks relevant questions, shows interest in client's responses",
      'Needs Improvement':
        "Some engagement but lacks energy or relevance to client's immediate interests",
      'Serious Problem':
        'Fails to engage, client shows little interest or becomes disengaged'
    },
    'Questioning Skills': {
      Excellent:
        "Asks insightful questions that reveal deep insights into client's needs and challenges",
      Good: 'Asks good, relevant questions that gather useful information',
      'Needs Improvement':
        'Asks basic, surface-level questions that miss deeper issues',
      'Serious Problem':
        'Fails to ask relevant questions, conversation remains superficial'
    }
  },
  'Needs Assessment': {
    'Active Listening': {
      Excellent:
        "Accurately reflects and summarizes client's points, asks follow-up questions",
      Good: 'Listens attentively, occasionally summarizes or clarifies points',
      'Needs Improvement':
        'Shows some listening but often misses key points, minimal summarizing',
      'Serious Problem':
        'Interrupts, ignores, or misinterprets client, fails to listen actively'
    },
    Empathy: {
      Excellent:
        "Deeply empathetic, acknowledges client's emotions and concerns thoughtfully",
      Good: 'Shows understanding and responds with empathy',
      'Needs Improvement':
        "Somewhat empathetic but sometimes misses client's emotional cues",
      'Serious Problem':
        'Lacks empathy, responds insensitively or dismissively'
    },
    'Tailored Solutions': {
      Excellent:
        'Highly tailored, addresses specific client pain points with detailed solutions',
      Good: 'Adequately tailored, covers general client needs and shows relevant benefits',
      'Needs Improvement':
        'Somewhat tailored, but often generic, lacks depth',
      'Serious Problem':
        "Generic, off-the-shelf solutions that don't address client-specific needs"
    }
  },
  Presentation: {
    'Value Proposition': {
      Excellent:
        "Very clear, compelling value proposition directly tied to client's specific needs",
      Good: 'Clear communication of benefits and value',
      'Needs Improvement':
        "Vague value proposition, not strongly connected to client's needs",
      'Serious Problem':
        'No clear value proposition, benefits are unclear or irrelevant'
    },
    'Clarity and Conciseness': {
      Excellent:
        'Extremely clear, uses simple language, avoids jargon, gets to the point',
      Good: 'Clear and concise, but occasionally uses jargon or takes longer to explain',
      'Needs Improvement':
        'Sometimes clear, but explanations can be confusing or too lengthy',
      'Serious Problem':
        'Confusing, uses excessive jargon, fails to get the point across effectively'
    },
    Anticipation: {
      Excellent:
        'Prepares thoroughly, addresses objections proactively before they arise',
      Good: 'Adequate preparation, handles most common objections well',
      'Needs Improvement':
        'Some preparation, but misses a few common objections',
      'Serious Problem':
        'Little to no preparation, struggles to handle objections'
    }
  },
  'Handling Objections': {
    'Response to Objections': {
      Excellent:
        'Addresses objections calmly and convincingly, turns objections into opportunities',
      Good: 'Handles objections well, provides reasonable responses',
      'Needs Improvement':
        'Provides basic responses but lacks depth or fails to fully overcome objections',
      'Serious Problem':
        'Struggles to address objections, becomes defensive or dismissive'
    },
    Reframing: {
      Excellent:
        'Skillfully reframes objections to highlight positive aspects or alternative perspectives',
      Good: 'Adequately reframes objections to mitigate concerns',
      'Needs Improvement':
        "Attempts to reframe but often fails to change client's perspective",
      'Serious Problem':
        'Fails to reframe, reinforces negative aspects instead'
    },
    'Closing Techniques': {
      Excellent:
        'Uses closing techniques effectively, secures commitment or next steps',
      Good: 'Closes effectively, usually secures some form of commitment',
      'Needs Improvement':
        'Attempts to close but is often hesitant or unclear',
      'Serious Problem':
        'Fails to close, leaves meeting without clear next steps'
    }
  },
  Interpersonal: {
    Confidence: {
      Excellent: 'Highly confident, inspires trust and credibility',
      Good: 'Confident, presents self well',
      'Needs Improvement':
        'Somewhat confident but occasionally uncertain',
      'Serious Problem':
        'Lacks confidence, appears unsure or untrustworthy'
    },
    Adaptability: {
      Excellent:
        'Highly adaptable, seamlessly changes approach as needed',
      Good: "Adapts well to client's needs adn responses",
      'Needs Improvement':
        'Some adaptability, but can be slow to adjust',
      'Serious Problem':
        "Rigid, fails to adjust approach based on client's feedback or needs"
    },
    'Verbal Communication': {
      Excellent:
        'Extremely clear, uses simple langauge, avoids jargon, gets to the point',
      Good: 'Clear and concise, but occasionally uses jargon or takes longer to explain',
      'Needs Improvement':
        'Sometimes clear, but explanations can be confusing or too lengthy',
      'Serious Problem':
        'Confusing, uses excessive jargon, fails to get the point across effectively'
    },
    Persuasiveness: {
      Excellent:
        'Highly persuasive, uses compelling arguments and evidence',
      Good: 'Persuasive, uses good arguments and evidence',
      'Needs Improvement':
        'Somewhat persuasive but lacks compelling arguments or evidence',
      'Serious Problem':
        'Not persuasive, arguments are weak or unconvincing'
    }
  }
} satisfies Record<
  SoftSkill,
  Record<Rubric, Record<RubricLevel, string>>
>;

export const HARD_CODED_DATA = {
  scenario_score: 80,
  percentile: 90,

  soft_skill_rubrics: (() => {
    const rubrics: Record<string, SoftSkillRatingRubric[]> = {
      Preparation: [
        {
          name: 'Product Knowledge',
          description:
            SoftSkillRubricDescription['Preparation'][
              'Product Knowledge'
            ],
          score: {
            level: 'Good',
            description:
              SoftSkillRubricLevelDescription['Preparation'][
                'Product Knowledge'
              ]['Good']
          }
        },
        {
          name: 'Goal Setting',
          description:
            SoftSkillRubricDescription['Preparation']['Goal Setting'],
          score: {
            level: 'Excellent',
            description:
              SoftSkillRubricLevelDescription['Preparation'][
                'Goal Setting'
              ]['Excellent']
          }
        },
        {
          name: 'Professional Introduction',
          description:
            SoftSkillRubricDescription['Preparation'][
              'Professional Introduction'
            ],
          score: {
            level: 'Serious Problem',
            description:
              SoftSkillRubricLevelDescription['Preparation'][
                'Professional Introduction'
              ]['Serious Problem']
          }
        }
      ],
      Opening: [
        {
          name: 'Agenda Setting',
          description:
            SoftSkillRubricDescription['Opening']['Agenda Setting'],
          score: {
            level: 'Good',
            description:
              SoftSkillRubricLevelDescription['Opening'][
                'Agenda Setting'
              ]['Good']
          }
        },
        {
          name: 'Engagement',
          description:
            SoftSkillRubricDescription['Opening']['Engagement'],
          score: {
            level: 'Excellent',
            description:
              SoftSkillRubricLevelDescription['Opening']['Engagement'][
                'Excellent'
              ]
          }
        },
        {
          name: 'Questioning Skills',
          description:
            SoftSkillRubricDescription['Opening']['Questioning Skills'],
          score: {
            level: 'Serious Problem',
            description:
              SoftSkillRubricLevelDescription['Opening'][
                'Questioning Skills'
              ]['Serious Problem']
          }
        }
      ],
      'Needs Assessment': [
        {
          name: 'Active Listening',
          description:
            SoftSkillRubricDescription['Needs Assessment'][
              'Active Listening'
            ],
          score: {
            level: 'Good',
            description:
              SoftSkillRubricLevelDescription['Needs Assessment'][
                'Active Listening'
              ]['Good']
          }
        },
        {
          name: 'Empathy',
          description:
            SoftSkillRubricDescription['Needs Assessment']['Empathy'],
          score: {
            level: 'Excellent',
            description:
              SoftSkillRubricLevelDescription['Needs Assessment'][
                'Empathy'
              ]['Excellent']
          }
        },
        {
          name: 'Tailored Solutions',
          description:
            SoftSkillRubricDescription['Needs Assessment'][
              'Tailored Solutions'
            ],
          score: {
            level: 'Serious Problem',
            description:
              SoftSkillRubricLevelDescription['Needs Assessment'][
                'Tailored Solutions'
              ]['Serious Problem']
          }
        }
      ],
      Presentation: [
        {
          name: 'Value Proposition',
          description:
            SoftSkillRubricDescription['Presentation'][
              'Value Proposition'
            ],
          score: {
            level: 'Good',
            description:
              SoftSkillRubricLevelDescription['Presentation'][
                'Value Proposition'
              ]['Good']
          }
        },
        {
          name: 'Clarity and Conciseness',
          description:
            SoftSkillRubricDescription['Presentation'][
              'Clarity and Conciseness'
            ],
          score: {
            level: 'Excellent',
            description:
              SoftSkillRubricLevelDescription['Presentation'][
                'Clarity and Conciseness'
              ]['Excellent']
          }
        },
        {
          name: 'Anticipation',
          description:
            SoftSkillRubricDescription['Presentation']['Anticipation'],
          score: {
            level: 'Serious Problem',
            description:
              SoftSkillRubricLevelDescription['Presentation'][
                'Anticipation'
              ]['Serious Problem']
          }
        }
      ],
      'Handling Objections': [
        {
          name: 'Response to Objections',
          description:
            SoftSkillRubricDescription['Handling Objections'][
              'Response to Objections'
            ],
          score: {
            level: 'Good',
            description:
              SoftSkillRubricLevelDescription['Handling Objections'][
                'Response to Objections'
              ]['Good']
          }
        },
        {
          name: 'Reframing',
          description:
            SoftSkillRubricDescription['Handling Objections'][
              'Reframing'
            ],
          score: {
            level: 'Excellent',
            description:
              SoftSkillRubricLevelDescription['Handling Objections'][
                'Reframing'
              ]['Excellent']
          }
        },
        {
          name: 'Closing Techniques',
          description:
            SoftSkillRubricDescription['Handling Objections'][
              'Closing Techniques'
            ],
          score: {
            level: 'Serious Problem',
            description:
              SoftSkillRubricLevelDescription['Handling Objections'][
                'Closing Techniques'
              ]['Serious Problem']
          }
        }
      ],
      Interpersonal: [
        {
          name: 'Confidence',
          description:
            SoftSkillRubricDescription['Interpersonal']['Confidence'],
          score: {
            level: 'Good',
            description:
              SoftSkillRubricLevelDescription['Interpersonal'][
                'Confidence'
              ]['Good']
          }
        },
        {
          name: 'Adaptability',
          description:
            SoftSkillRubricDescription['Interpersonal']['Adaptability'],
          score: {
            level: 'Excellent',
            description:
              SoftSkillRubricLevelDescription['Interpersonal'][
                'Adaptability'
              ]['Excellent']
          }
        },
        {
          name: 'Verbal Communication',
          description:
            SoftSkillRubricDescription['Interpersonal'][
              'Verbal Communication'
            ],
          score: {
            level: 'Serious Problem',
            description:
              SoftSkillRubricLevelDescription['Interpersonal'][
                'Verbal Communication'
              ]['Serious Problem']
          }
        },
        {
          name: 'Persuasiveness',
          description:
            SoftSkillRubricDescription['Interpersonal'][
              'Persuasiveness'
            ],
          score: {
            level: 'Serious Problem',
            description:
              SoftSkillRubricLevelDescription['Interpersonal'][
                'Persuasiveness'
              ]['Serious Problem']
          }
        }
      ]
    } satisfies Record<SoftSkill, SoftSkillRatingRubric[]>;

    return rubrics;
  })()
};

/** Learner is competent if their score is at 80 or higher */
function isCompetent(score: number, SCORE_THRESHOLD = 80): boolean {
  const isCompetent = score >= SCORE_THRESHOLD;

  return isCompetent;
}

async function findAllAttempts(
  learnerIdObj: mongoose.Schema.Types.ObjectId,
  scenarioIdObj: mongoose.Schema.Types.ObjectId,
  currentAttemptId: string
) {
  const allAttemptDocs = await Simulation.find(
    {
      learner_id: learnerIdObj, // Simulations of learner
      scenario_id: scenarioIdObj, // Simulations for a scenario
      ended_at: { $ne: null } // Simulations that have ended
    },
    undefined,
    { sort: { started_at: -1 } } // From most to least recent
  ).lean();
  const allAttempts: SimulationTypeLeanSmall[] = allAttemptDocs.map(
    (sim) => ({
      _id: String(sim._id),
      started_at: sim.started_at,
      ended_at: sim.ended_at
    })
  );

  let previousAttempt: SimulationTypeLeanSmall | undefined;
  let nextAttempt: SimulationTypeLeanSmall | undefined;

  /** Find current simulation, then infer previous and next simulations */
  allAttempts.forEach((attempt, idx) => {
    const attemptId = attempt._id;
    if (attemptId !== currentAttemptId) return;

    /**
     * Simulations are ordered from most to least recent,
     * so older simulation is next in array
     */
    previousAttempt = allAttempts[idx + 1];
    nextAttempt = allAttempts[idx - 1];
  });

  return { allAttempts, previousAttempt, nextAttempt };
}

async function getScenarioStatuses(
  learnerObjectId: mongoose.Schema.Types.ObjectId
) {
  const scenarios = await Scenario.find({}, undefined, {
    sort: { scenario_number: -1 } // From last to first scenario
  }).lean();
  const learnerSims = await Simulation.find({
    learner_id: learnerObjectId, // Simulations of learner
    ended_at: { $ne: null } // Simulations that are finished
  }).lean();

  const scenarioStatusMap = new Map<string, boolean>();
  for (const scenario of scenarios) {
    const scenarioId = String(scenario._id);

    scenarioStatusMap.set(scenarioId, false);
  }

  for (const sim of learnerSims) {
    const scenarioId = String(sim.scenario_id);

    const isIdInMap = scenarioStatusMap.has(scenarioId);
    if (!isIdInMap) {
      console.warn('Simulation is for unknown scenario...?');

      continue;
    }

    scenarioStatusMap.set(scenarioId, true);
  }

  const statuses: ScenarioStatus[] = scenarios.map((scenario) => {
    const scenarioId = String(scenario._id);

    let isFinished = scenarioStatusMap.get(scenarioId);
    if (isFinished === undefined) {
      console.warn(
        'Scenario status not found...? Defaulting to unfinished'
      );

      isFinished = false;
    }

    return { scenario, isFinished };
  });

  return statuses;
}

/** Default to no next scenario if it is already finished */
async function determineNextScenario(
  statuses: ScenarioStatus[],
  currentScenario: ScenarioTypeLean
) {
  if (currentScenario.is_standalone) return null;

  const currentScenarioNumber = currentScenario.scenario_number;

  const nextScenario = await Scenario.findOne({
    scenario_number: currentScenarioNumber + 1
  }).lean();
  if (nextScenario === null) return null;

  const nextScenarioId = String(nextScenario._id);
  const nextScenarioStatus = statuses.find(
    ({ scenario }) => String(scenario._id) === nextScenarioId
  );

  const isNextScenarioFinished =
    nextScenarioStatus?.isFinished ?? false;
  if (isNextScenarioFinished) return null;

  return nextScenario;
}

async function getLearnerTips(simIdObj: mongoose.Types.ObjectId) {
  const tipsDoc = await Agent_Evaluator.findOne({
    simulation_id: simIdObj
  }).lean();
  if (tipsDoc === null) return [];

  const tipsPromises = [
    tipsDoc.transcript_tips_prompt1,
    tipsDoc.transcript_tips_prompt2,
    tipsDoc.transcript_tips_prompt3
  ]
    .filter((tip) => typeof tip === 'string')
    .map((tip) => tip.replace(/\n/g, '\n\n')) // Double newlines to ensure spacing. Unnecessary newlines are removed after parsing
    .map((tip) => marked.parse(tip));

  const tips: string[] = await Promise.all(tipsPromises);

  return tips;
}

async function getSoftSkillsdata(simIdObj: mongoose.Types.ObjectId) {
  const softSkillDoc = await Agent_Softskill.findOne({
    simulation_id: simIdObj
  });
  if (softSkillDoc === null) return null;

  const dynamicData = softSkillDoc.soft_skills_feedback ?? null;
  if (dynamicData === null) return null;

  /** Dynamic data only contains numerical data for now */
  const NO_DYNAMIC_DATA_TEXT = '';

  const softSkillsData: SoftSkillsData = {
    summary: NO_DYNAMIC_DATA_TEXT, // Shown in soft skills card
    ratings: []
  };

  const parts = dynamicData.split(', ');
  for (const part of parts) {
    const match = part.match(RawSkillRegex)?.groups;
    if (match === undefined) continue;

    const { data: parsed } = RawSkillRegexSchema.safeParse(match);
    if (parsed === undefined) continue;

    const { raw_skill, score, total } = parsed;
    const skill = startCase(raw_skill);
    const rubrics = HARD_CODED_DATA.soft_skill_rubrics[skill] ?? [];

    const rating: SoftSkillRating = {
      ...{ skill, score, total },
      description: NO_DYNAMIC_DATA_TEXT, // "Explanation" for each soft skill
      rubrics
    };

    softSkillsData.ratings.push(rating);
  }

  return softSkillsData;
}

const resultsHelper = {
  isCompetent,
  findAllAttempts,
  getScenarioStatuses,
  determineNextScenario,
  getLearnerTips,
  getSoftSkillsdata
};

export default resultsHelper;
