import type { CallSheet } from "./types";

export const SAMPLE_CALL_SHEET: CallSheet = {
  date: "2026-12-20",
  location: "Hill View Bungalow, 123 Green Valley Road, Lonavala, Maharashtra 410401",
  callTime: "06:00",
  scenes: [
    {
      id: "sample-scene-1",
      number: "12A",
      description: "Aarav and Meera's emotional conversation on the balcony (Day)",
      time: "07:00",
    },
    {
      id: "sample-scene-2",
      number: "12B",
      description: "Aarav receives a shocking phone call (Day)",
      time: "09:45",
    },
    {
      id: "sample-scene-3",
      number: "13",
      description: "Family breakfast scene (Day)",
      time: "11:30",
    },
    {
      id: "sample-scene-4",
      number: "14",
      description: "Aarav leaves the house in anger (Day)",
      time: "14:00",
    },
    {
      id: "sample-scene-5",
      number: "15",
      description: "Meera crying alone in her room (Day)",
      time: "15:15",
    },
    {
      id: "sample-scene-6",
      number: "16",
      description: "Rain sequence, Aarav drives away (Evening)",
      time: "17:30",
    },
  ],
  cast: [
    {
      id: "sample-cast-1",
      name: "Rohit Verma",
      character: "Aarav",
      time: "06:00",
    },
    {
      id: "sample-cast-2",
      name: "Tanvi Sharma",
      character: "Meera",
      time: "06:00",
    },
    {
      id: "sample-cast-3",
      name: "Anil Kumar",
      character: "Meera's father",
      time: "09:00",
    },
    {
      id: "sample-cast-4",
      name: "Pooja Singh",
      character: "Meera's mother",
      time: "09:00",
    },
    {
      id: "sample-cast-5",
      name: "Raghav Soni",
      character: "Younger brother",
      time: "09:30",
    },
  ],
};

export const EMPTY_CALL_SHEET: CallSheet = {
  date: "",
  location: "",
  callTime: "",
  scenes: [],
  cast: [],
};
