import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { describeError } from '../services/api';
import { resolveActiveSubjectId } from '../services/subjectSelection';

/**
 * Loads something about the person this screen is for: the one in the address, else the one chosen on the home screen,
 * else the user. Loads again whenever the screen opens. Answers to an older request are ignored.
 */
export function useSubjectData<T>(load: (subjectId: string) => Promise<T>) {
  const { subjectId } = useLocalSearchParams<{ subjectId?: string }>();
  const [state, setState] = useState<{ data?: T; error?: string; subjectId?: string }>({});
  const request = useRef(0);
  const loader = useRef(load);
  loader.current = load;

  const reload = useCallback(async () => {
    const own = ++request.current;
    try {
      const id = await resolveActiveSubjectId(subjectId || null);
      if (!id) throw new Error('No person to load');
      const data = await loader.current(id);
      if (own === request.current) setState({ data, subjectId: id });
    } catch (error) {
      if (own === request.current) setState((old) => ({ ...old, error: describeError(error) }));
    }
  }, [subjectId]);

  useFocusEffect(useCallback(() => {
    void reload();
    return () => { request.current++; };
  }, [reload]));

  return { ...state, reload };
}
