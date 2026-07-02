import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { invoiceApi } from "../api/invoiceApi";
import toast from "react-hot-toast";

export const useInvoices = (params = {}) =>
  useQuery({
    queryKey: ["invoices", params],
    queryFn: () => invoiceApi.getAll(params),
  });

export const useInvoiceStats = () =>
  useQuery({ queryKey: ["inv-stats"], queryFn: invoiceApi.getStats });

export const useCreateInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: invoiceApi.create,
    onSuccess: () => {
      toast.success("Invoice created");
      qc.invalidateQueries({ queryKey: ["invoices"] });
    },
  });
};

export const useMarkPaid = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => invoiceApi.markPaid(id, data),
    onSuccess: () => {
      toast.success("Invoice marked paid ✓ — Revenue recorded in Accounts");
      qc.invalidateQueries({ queryKey: ["invoices"] });
    },
  });
};

export const usePartialPayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => invoiceApi.partialPayment(id, data),
    onSuccess: () => {
      toast.success("Payment recorded");
      qc.invalidateQueries({ queryKey: ["invoices"] });
    },
  });
};

export const useDeleteInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: invoiceApi.delete,
    onSuccess: () => {
      toast.success("Invoice deleted");
      qc.invalidateQueries({ queryKey: ["invoices"] });
    },
  });
};
