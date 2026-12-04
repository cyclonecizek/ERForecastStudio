const WX_TOK = /^(\+|-|VC)?(MI|PR|BC|DR|BL|SH|TS|FZ)?(DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS)*$/;
function parseTAF(text, reference = new Date()){
  const toks = String(text || "").replace(/=/g, " ").split(/\s+/).filter(Boolean);
  if (!toks.length) return null;
  let i = 0; if (toks[i] === "TAF") i++; if (toks[i] === "AMD" || toks[i] === "COR") i++;
  const stn = toks[i++]; if (!/^[A-Z]{4}$/.test(stn || "")) return null;
  let issue = null; if (/^\d{6}Z$/.test(toks[i] || "")){ issue = toks[i]; i++; }
  const vp = toks[i] && toks[i].match(/^(\d{2})(\d{2})\/(\d{2})(\d{2})$/); if (!vp) return null; i++;
  const near = (dd, hh, mm, anchor) => {
    const d = new Date(anchor);
    const choices = [-1, 0, 1].map(offset => {
      const first = Date.UTC(d.getUTCFullYear(), d.getUTCMonth()+offset, +dd);
      return new Date(first).getUTCDate() === +dd ? first + (+hh*60 + +(mm || 0))*60000 : NaN;
    }).filter(Number.isFinite);
    return choices.sort((a,b) => Math.abs(a-anchor)-Math.abs(b-anchor))[0];
  };
  const from = near(vp[1], vp[2], 0, +reference);
  const at = (dd, hh, mm) => near(dd, hh, mm, from);
  const to = at(vp[3], vp[4]);
  if (!(to > from)) return null;
  const groups = []; let cur = { type:"BASE", a:from, b:to, raw:[] }; groups.push(cur);
  for (; i < toks.length; i++){
    const t = toks[i];
    let m;
    if ((m = t.match(/^FM(\d{2})(\d{2})(\d{2})$/))){ cur = { type:"FM", a:at(m[1], m[2], m[3]), b:to, raw:[t] }; groups.push(cur); continue; }
    if (t === "BECMG" || t === "TEMPO" || /^PROB\d{2}$/.test(t)){
      const pr = /^PROB/.test(t) ? t : null; let type = pr ? "PROB" : t; let j = i + 1;
      if (pr && toks[j] === "TEMPO"){ type = "TEMPO"; j++; }
      const w = toks[j] && toks[j].match(/^(\d{2})(\d{2})\/(\d{2})(\d{2})$/);
      if (w){ cur = { type, a:at(w[1], w[2]), b:at(w[3], w[4]), raw:[t], prob:pr }; groups.push(cur); i = j; continue; }
    }
    cur.raw.push(t);
    if ((m = t.match(/^(VRB|\d{3})(\d{2,3})(?:G(\d{2,3}))?KT$/))){ cur.wind = { d: m[1] === "VRB" ? null : +m[1], s:+m[2], g: m[3] ? +m[3] : null, vrb: m[1] === "VRB", raw:t }; continue; }
    if (/^\d{4}$/.test(t) && !/^\d{4}\/\d{4}$/.test(t)){ cur.vis = +t; continue; }
    if ((m = t.match(/^(P)?(\d+)(?:\/(\d))?SM$/))){ const whole = m[3] && /^\d+$/.test(toks[i-1]) && toks[i-1].length < 3 ? Number(toks[i-1]) : 0; const v = m[3] ? whole + Number(m[2])/Number(m[3]) : Number(m[2]); cur.vis = m[1] ? 9999 : Math.round(v*1609.34); continue; }
    if ((m = t.match(/^(\d)\s*$/))) continue;
    if ((m = t.match(/^(FEW|SCT|BKN|OVC|VV)(\d{3})(CB|TCU)?$/))){ (cur.sky = cur.sky || []).push({ c:m[1], h:+m[2]*100, cb:m[3] || "" }); continue; }
    if (/^(SKC|NSC|CLR|NCD)$/.test(t)){ cur.sky = []; cur.skyClear = t; continue; }
    if ((m = t.match(/^QNH(\d{4})INS$/))){ cur.qnh = +m[1]/100; continue; }
    if (t === "NSW"){ cur.wx = []; cur.nsw = true; continue; }
    if (t !== "AMD" && t !== "NOT" && t !== "SKED" && !/^T[XN]/.test(t) && WX_TOK.test(t) && t.length >= 2){ (cur.wx = cur.wx || []).push(t); continue; }
  }
  return { stn, issue, from, to, groups };
}
