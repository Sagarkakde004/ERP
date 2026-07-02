import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { accountApi } from "../api/accountApi";
import toast from "react-hot-toast";

export const useAccounts = (params = {}) =>
  useQuery({
    queryKey: ["accounts", params],
    queryFn: () => accountApi.getAll(params),
  });

export const useAccountStats = () =>
  useQuery({ queryKey: ["acc-stats"], queryFn: accountApi.getStats });

export const useBalanceSheet = () =>
  useQuery({
    queryKey: ["balance-sheet"],
    queryFn: accountApi.getBalanceSheet,
    staleTime: 60_000,
  });

export const useAddExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: accountApi.addExpense,
    onSuccess: () => {
      toast.success("Expense added");
      qc.invalidateQueries({ queryKey: ["accounts"] });
    },
  });
};

export const useDeleteAccount = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: accountApi.delete,
    onSuccess: () => {
      toast.success("Entry deleted");
      qc.invalidateQueries({ queryKey: ["accounts"] });
    },
    onError: (e) =>
      toast.error(e.response?.data?.message || "Cannot delete entry"),
  });
};
