export const formatCurrency = (amount) => {
  if (amount == null) return "₹0";
  return "₹" + Number(amount).toLocaleString("en-IN");
};

export const formatDate = (date) => {
  if (!date) return "—";
  try {
    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return date;
  }
};

export const formatDateInput = (date) => {
  if (!date) return "";
  return date.substring(0, 10);
};

export const today = () => new Date().toISOString().substring(0, 10);

export const capitalize = (s) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
