export type Scene = {
  id: string;
  number: string;
  description: string;
  time: string; // "HH:MM"
};

export type CastMember = {
  id: string;
  name: string;
  character: string;
  time: string; // "HH:MM"
};

export type CallSheet = {
  date: string; // "YYYY-MM-DD"
  location: string;
  callTime: string; // "HH:MM"
  scenes: Scene[];
  cast: CastMember[];
};
