import { useCallback, useEffect, useState } from "react";
import {
  DEC_STORAGE_KEY,
  emptyDecStore,
  listDecSubmissions,
  dayRev,
  hiddenDecCount,
  loadDecStore,
  mergeDecSubmissions,
  saveDecStore,
  type DecStore,
  type DecSubmission,
} from "../lib/dec-storage";

export function useDecPractice() {
  const [store, setStore] = useState<DecStore>(() => loadDecStore());
  const [saveBlocked, setSaveBlocked] = useState(false);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === DEC_STORAGE_KEY) setStore(loadDecStore());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: DecStore) => {
    setStore(next);
    setSaveBlocked(!saveDecStore(next));
  }, []);

  const saveDay = useCallback(
    (submission: DecSubmission) => {
      commit({ ...store, submissions: { ...store.submissions, [submission.date]: { ...submission, rev: dayRev(submission.date) } } });
    },
    [commit, store.submissions],
  );

  const clearDay = useCallback(
    (date: string) => {
      const submissions = { ...store.submissions };
      delete submissions[date];
      commit({ ...store, submissions });
    },
    [commit, store.submissions],
  );

  // Clearing everything also clears the hidden older answers.
  const clearAll = useCallback(() => commit(emptyDecStore()), [commit]);

  const importDays = useCallback(
    (incoming: DecSubmission[]) => commit(mergeDecSubmissions(store, incoming)),
    [commit, store],
  );

  return {
    store,
    submissions: listDecSubmissions(store),
    saveBlocked,
    hiddenCount: hiddenDecCount(store),
    saveDay,
    clearDay,
    clearAll,
    importDays,
  };
}
