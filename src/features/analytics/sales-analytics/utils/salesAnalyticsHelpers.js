export const formatChannelName = (channel) => {
  const c = String(channel || "").toLowerCase();
  if (c === "pos") return "POS Counter";
  if (c === "invoice") return "Tax Invoice";
  return channel || "Other";
};

export const normalizeChannelsForChart = (channels = []) =>
  (Array.isArray(channels) ? channels : []).map((ch) => ({
    ...ch,
    channelLabel: formatChannelName(ch.channel),
  }));
