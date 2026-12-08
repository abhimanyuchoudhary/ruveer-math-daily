import { useCallback, useEffect, useState } from "react";
import {
  Q1_STORAGE_KEY,
  emptyQ1Store,
  listQ1Submissions,
  dayRev,
  hiddenQ1Count,
  loadQ1Store,
  mergeQ1Submissions,
  saveQ1Store,
  type Q1Store,
  type Q1Submission,
} from "../lib/q1-storage";

export function useQ1Practice() {
  const [store, setStore] = useState<Q1Store>(() => loadQ1Store());
  const [saveBlocked, setSaveBlocked] = useState(false);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === Q1_STORAGE_KEY) setStore(loadQ1Store());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: Q1Store) => {
    setStore(next);
    setSaveBlocked(!saveQ1Store(next));
  }, []);

  const saveDay = useCallback(
    (submission: Q1Submission) => {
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
  const clearAll = useCallback(() => commit(emptyQ1Store()), [commit]);

  const importDays = useCallback(
    (incoming: Q1Submission[]) => commit(mergeQ1Submissions(store, incoming)),
    [commit, store],
  );

  return {
    store,
    submissions: listQ1Submissions(store),
    saveBlocked,
    hiddenCount: hiddenQ1Count(store),
    saveDay,
    clearDay,
    clearAll,
    importDays,
  };
}
