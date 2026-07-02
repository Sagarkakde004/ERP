import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { quotationApi } from "../api/quotationApi";
import toast from "react-hot-toast";

export const useQuotations = (params = {}) =>
  useQuery({
    queryKey: ["quotations", params],
    queryFn: () => quotationApi.getAll(params),
  });

export const useQuotationStats = () =>
  useQuery({ queryKey: ["quot-stats"], queryFn: quotationApi.getStats });

export const useQuotationSummary = (eventId) =>
  useQuery({
    queryKey: ["quot-summary", eventId],
    queryFn: () => quotationApi.getSummary(eventId),
    enabled: !!eventId,
  });

export const useCreateQuotation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: quotationApi.create,
    onSuccess: () => {
      toast.success("Quotation saved");
      qc.invalidateQueries({ queryKey: ["quotations"] });
    },
  });
};

export const useUpdateQuotation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => quotationApi.update(id, data),
    onSuccess: () => {
      toast.success("Quotation updated");
      qc.invalidateQueries({ queryKey: ["quotations"] });
    },
  });
};

export const useUpdateQuotationStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => quotationApi.updateStatus(id, status),
    onSuccess: () => {
      toast.success("Status updated");
      qc.invalidateQueries({ queryKey: ["quotations"] });
      qc.invalidateQueries({ queryKey: ["events"] });
    },
  });
};

export const useDeleteQuotation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: quotationApi.delete,
    onSuccess: () => {
      toast.success("Quotation deleted");
      qc.invalidateQueries({ queryKey: ["quotations"] });
    },
    onError: (e) =>
      toast.error(e.response?.data?.message || "Cannot delete quotation"),
  });
};
