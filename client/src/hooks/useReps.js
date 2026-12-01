import { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";

const sortByName = (list) => [...list].sort((a, b) => (a.name || "").localeCompare(b.name || ""));

export default function useReps() {
  const [reps, setReps] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await base44.entities.SalesRep.list("name", 200);
      setReps(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsubscribe = base44.entities.SalesRep.subscribe((event) => {
      setReps((prev) => {
        if (event.type === "delete" || !event.data) {
          return prev.filter((r) => r.id !== event.id);
        }
        const rest = prev.filter((r) => r.id !== event.id);
        return sortByName([...rest, event.data]);
      });
    });
    return () => unsubscribe();
  }, [load]);

  const addRep = async (data) => {
    const created = await base44.entities.SalesRep.create({ active: true, ...data });
    setReps((prev) => sortByName([...prev.filter((r) => r.id !== created.id), created]));
    return created;
  };

  const updateRep = async (id, data) => {
    const saved = await base44.entities.SalesRep.update(id, data);
    setReps((prev) => sortByName(prev.map((r) => (r.id === id ? saved : r))));
    return saved;
  };

  const deleteRep = async (id) => {
    await base44.entities.SalesRep.delete(id);
    setReps((prev) => prev.filter((r) => r.id !== id));
  };

  return { reps, loading, addRep, updateRep, deleteRep, reload: load };
}