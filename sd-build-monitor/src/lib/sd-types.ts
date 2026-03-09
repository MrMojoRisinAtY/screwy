// Types matching Screwdriver.cd API v4 structure
// These mirror the actual SD API responses for drop-in compatibility

export type SDBuildStatus =
  | "QUEUED"
  | "RUNNING"
  | "SUCCESS"
  | "FAILURE"
  | "ABORTED"
  | "COLLAPSED"
  | "BLOCKED"
  | "FROZEN"
  | "UNSTABLE";

export interface SDPipeline {
  id: number;
  scmUri: string;
  scmRepo: {
    branch: string;
    name: string;
    url: string;
    rootDir: string;
  };
  scmContext: string;
  createTime: string;
  admins: Record<string, boolean>;
  workflowGraph: SDWorkflowGraph;
  annotations: Record<string, string>;
  lastEventId?: number;
  name: string; // display alias
}

export interface SDWorkflowGraph {
  nodes: SDWorkflowNode[];
  edges: SDWorkflowEdge[];
}

export interface SDWorkflowNode {
  name: string;
  id?: number; // job ID
  status?: SDBuildStatus;
  displayName?: string;
}

export interface SDWorkflowEdge {
  src: string;
  dest: string;
  join?: boolean; // AND join (fan-in)
}

export interface SDJob {
  id: number;
  name: string;
  pipelineId: number;
  state: "ENABLED" | "DISABLED";
  archived: boolean;
  permutations: SDJobPermutation[];
  annotations: Record<string, string>;
}

export interface SDJobPermutation {
  image: string;
  commands: SDCommand[];
  environment: Record<string, string>;
}

export interface SDCommand {
  name: string;
  command: string;
}

export interface SDBuild {
  id: number;
  jobId: number;
  eventId: number;
  number: number;
  status: SDBuildStatus;
  statusMessage?: string;
  startTime: string;
  endTime?: string;
  createTime: string;
  meta: Record<string, unknown>;
  steps: SDStep[];
  commit: SDCommit;
  duration?: number;
  stats?: {
    imagePullStartTime?: string;
    hostname?: string;
  };
}

export interface SDStep {
  name: string;
  startTime?: string;
  endTime?: string;
  code?: number; // exit code
  lines?: number; // total log lines
  command?: string;
}

export interface SDCommit {
  sha: string;
  message: string;
  author: {
    name: string;
    username: string;
    avatar?: string;
  };
  committer?: {
    name: string;
    username: string;
  };
  url?: string;
}

export interface SDEvent {
  id: number;
  pipelineId: number;
  type: "pipeline" | "pr";
  startFrom: string;
  causeMessage: string;
  commit: SDCommit;
  createTime: string;
  creator: {
    name: string;
    username: string;
  };
  sha: string;
  workflowGraph: SDWorkflowGraph;
  builds?: SDBuild[];
}

export interface SDLogLine {
  t: number; // timestamp (unix ms)
  m: string; // message
  n: number; // line number
}

// Auth types for Athenz integration readiness
export interface AuthUser {
  username: string;
  displayName: string;
  avatar?: string;
  scmContext: string;
  role: "guest" | "viewer" | "operator" | "admin";
  token?: string;
}

export interface AuthConfig {
  provider: "github" | "gitlab" | "bitbucket";
  athenz?: {
    zmsUrl: string;
    ztsUrl: string;
    domain: string;
  };
}
