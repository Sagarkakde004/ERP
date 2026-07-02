import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { paymentApi } from "../api/paymentApi";
import toast from "react-hot-toast";

export const usePayments = (params = {}) =>
  useQuery({
    queryKey: ["payments", params],
    queryFn: () => paymentApi.getAll(params),
  });

export const usePaymentStats = () =>
  useQuery({ queryKey: ["pay-stats"], queryFn: paymentApi.getStats });

export const useDeletePayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: paymentApi.delete,
    onSuccess: () => {
      toast.success("Payment deleted, balances updated");
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["events"] });
    },
  });
};
