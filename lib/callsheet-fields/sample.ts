import type { CallSheet } from "./types";

export const SAMPLE_CALL_SHEET: CallSheet = {
  date: "2026-12-20",
  location: "Kizhakkedathu House, Princess Street, Fort Kochi, Kerala 682001",
  callTime: "06:00",
  scenes: [
    {
      id: "sample-scene-1",
      number: "12A",
      description: "Hari and Lakshmi's quiet conversation on the sit-out (Day)",
      time: "07:00",
    },
    {
      id: "sample-scene-2",
      number: "12B",
      description: "Hari receives an urgent phone call from Ernakulam (Day)",
      time: "09:45",
    },
    {
      id: "sample-scene-3",
      number: "13",
      description: "Family breakfast at the dining table (Day)",
      time: "11:30",
    },
    {
      id: "sample-scene-4",
      number: "14",
      description: "Hari leaves the tharavadu in anger (Day)",
      time: "14:00",
    },
    {
      id: "sample-scene-5",
      number: "15",
      description: "Lakshmi crying alone near the nadumuttam (Day)",
      time: "15:15",
    },
    {
      id: "sample-scene-6",
      number: "16",
      description: "Monsoon rain sequence, Hari rides away on his bike (Evening)",
      time: "17:30",
    },
  ],
  cast: [
    {
      id: "sample-cast-1",
      name: "Arjun Menon",
      character: "Hari",
      time: "06:00",
    },
    {
      id: "sample-cast-2",
      name: "Nandana Varma",
      character: "Lakshmi",
      time: "06:00",
    },
    {
      id: "sample-cast-3",
      name: "Ramesh Kurup",
      character: "Narayanan Nair (Father)",
      time: "09:00",
    },
    {
      id: "sample-cast-4",
      name: "Sreelatha Nair",
      character: "Devaki (Mother)",
      time: "09:00",
    },
    {
      id: "sample-cast-5",
      name: "Akhil George",
      character: "Unni (Younger brother)",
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
