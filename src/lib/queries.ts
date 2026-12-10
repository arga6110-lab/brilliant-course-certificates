import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Entry } from "@/lib/entries";

export const classesQuery = queryOptions({
  queryKey: ["classes"],
  queryFn: async () => {
    const { data, error } = await supabase.from("classes").select("name").order("sort_order");
    if (error) throw new Error(error.message);
    return data.map((c) => c.name);
  },
  staleTime: 5 * 60_000,
});

export const isAdminQuery = (userId: string) =>
  queryOptions({
    queryKey: ["is-admin", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw new Error(error.message);
      return data === true;
    },
  });

const PAGE = 1000;

// The API returns at most 1000 rows per request, so page until a short page arrives.
export const entriesQuery = queryOptions({
  queryKey: ["entries"],
  queryFn: async () => {
    const all: Entry[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from("certificate_entries")
        .select("*")
        .order("created_at")
        .order("id")
        .range(from, from + PAGE - 1);
      if (error) throw new Error(error.message);
      all.push(...data);
      if (data.length < PAGE) return all;
    }
  },
});
