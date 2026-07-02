import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { packageApi } from "../api/packageApi";
import toast from "react-hot-toast";

export const useDefaultPackages = () =>
  useQuery({
    queryKey: ["pkg-defaults"],
    queryFn: packageApi.getDefaults,
    staleTime: 300_000,
  });

export const usePackagePrice = (id, guestCount) =>
  useQuery({
    queryKey: ["pkg-price", id, guestCount],
    queryFn: () => packageApi.calcPrice(id, guestCount),
    enabled: !!id && !!guestCount,
  });

export const useSavedPackages = (params = {}) =>
  useQuery({
    queryKey: ["pkg-saved", params],
    queryFn: () => packageApi.getSaved(params),
  });

export const useQuickSavePackage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: packageApi.quickSave,
    onSuccess: () => {
      toast.success("Package saved!");
      qc.invalidateQueries({ queryKey: ["pkg-saved"] });
    },
  });
};

export const useSaveCustomizedPackage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: packageApi.saveCustomized,
    onSuccess: () => {
      toast.success("Customized package saved!");
      qc.invalidateQueries({ queryKey: ["pkg-saved"] });
    },
  });
};

export const useDeleteSavedPackage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: packageApi.deleteSaved,
    onSuccess: () => {
      toast.success("Package deleted");
      qc.invalidateQueries({ queryKey: ["pkg-saved"] });
    },
  });
};
