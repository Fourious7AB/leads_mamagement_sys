import { useState, useEffect, useCallback } from "react";
import { base44 } from "@/api/base44Client";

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

  useEffect(() => { load(); }, [load]);

  const sortByName = (list) => [...list].sort((a, b) => (a.name || "").localeCompare(b.name || ""));

  const addRep = async (data) => {
    const created = await base44.entities.SalesRep.create({ active: true, ...data });
    setReps((prev) => sortByName([...prev, created]));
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