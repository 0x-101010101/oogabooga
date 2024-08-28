import { Howl } from "howler";
import { useOBPersistedStore } from "@/store/persisted-store";
import { useCallback } from "react";

const OOGA_BOOGA_SOUND = "/sound/ooga-booga.wav";
const OOGA_BOOGA_START_END_TIMES = [
  { start: 0, end: 2150 },
  { start: 2662, end: 4918 },
  { start: 5482, end: 7756 },
  { start: 8426, end: 9854 },
  { start: 10700, end: 12861 },
  { start: 13486, end: 15037 },
  { start: 15954, end: 17664 },
  { start: 18739, end: 20696 },
  { start: 21437, end: 23270 },
];

export const useObSound = () => {
  const isSound = useOBPersistedStore.use.isSound();

  const playOogaBooga = useCallback(() => {
    if (!isSound) return;
    const soundIndex = Math.floor(
      Math.random() * OOGA_BOOGA_START_END_TIMES.length
    );

    const sound = new Howl({
      src: [OOGA_BOOGA_SOUND],
      sprite: {
        oogaBooga: [
          OOGA_BOOGA_START_END_TIMES[soundIndex].start,
          OOGA_BOOGA_START_END_TIMES[soundIndex].end -
            OOGA_BOOGA_START_END_TIMES[soundIndex].start,
        ],
      },
    });

    sound.play("oogaBooga");
  }, [isSound]);

  return { playOogaBooga };
};
