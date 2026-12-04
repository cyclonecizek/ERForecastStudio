// Heights are meters above ground. Speeds are knots.
type Speed = number | null;
const Z54 = 16.46, Z200 = 60.96;
function windAt(height: number, ten: Speed, eighty: Speed): Speed {
  if (ten == null) return null;
  if (eighty == null) return ten * (height / 10) ** 0.14;
  return Math.max(0, ten + (eighty - ten) * Math.log(height / 10) / Math.log(8));
}
function gustFactor(ten: Speed, peak: Speed): Speed {
  if (ten == null) return null;
  if (peak == null || ten < 0.5 || peak < ten) return 1.3;
  return Math.min(2.5, peak / ten);
}
function peakAt(height: number, sustained: Speed, factor: Speed): Speed {
  if (sustained == null || factor == null) return null;
  return sustained * (1 + (factor - 1) * Math.log(10 / 0.03) / Math.log(height / 0.03));
}
