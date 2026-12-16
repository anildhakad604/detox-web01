"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LABELS, PRICES, nm10, typingMobile } from "@/lib/pricing";

/* eslint-disable @next/next/no-img-element */

const SITE_KEY = process.env.NEXT_PUBLIC_SITE_KEY || "";
const API = "/api/fun-cod";
const PHONE_HREF = "tel:+919752604144";
const PHONE_TEXT = "+91 9752604144";
const CONTENT = { content_name: "Anti Addiction", content_ids: ["anti-addiction"] };

type Fbq = (...args: unknown[]) => void;
function fbq(...args: unknown[]) {
  const f = (window as unknown as { fbq?: Fbq }).fbq;
  if (typeof f === "function") f(...args);
}

function ck(n: string) {
  const m = document.cookie.match(new RegExp("(^| )" + n + "=([^;]+)"));
  return m ? m[2] : "";
}

function headers() {
  return { "Content-Type": "application/json", "x-site-key": SITE_KEY };
}

type Field = "nm" | "mb" | "pin" | "ad";
type Errors = Record<Field, string>;
const NO_ERRORS: Errors = { nm: "", mb: "", pin: "", ad: "" };
const SUBMIT_TEXT = "✅ ऑर्डर कन्फर्म करें";

type Success = { name: string; pack: string; id: string };

export default function Landing() {
  const [qty, setQty] = useState(1);
  const [orderOpen, setOrderOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [pin, setPin] = useState("");
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<Errors>(NO_ERRORS);
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState<Success | null>(null);

  const utm = useRef<Record<string, string>>({});
  const opened = useRef(false);
  const atcSent = useRef<Record<number, boolean>>({});
  const leadSent = useRef(false);
  const leadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const orderOpenRef = useRef(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const fieldRefs = {
    nm: useRef<HTMLInputElement>(null),
    mb: useRef<HTMLInputElement>(null),
    pin: useRef<HTMLInputElement>(null),
    ad: useRef<HTMLTextAreaElement>(null),
  };
  // Latest form values for the debounced lead call.
  const formRef = useRef({ name, pin, address, qty });
  formRef.current = { name, pin, address, qty };

  /* UTM capture, visit beacon and ViewContent: once per page load. */
  useEffect(() => {
    const qp = new URLSearchParams(location.search);
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"].forEach((k) => {
      const v = qp.get(k);
      if (v) utm.current[k] = v;
    });
    const U = utm.current;
    try {
      let sid = sessionStorage.getItem("ns_sid");
      if (!sid) {
        sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem("ns_sid", sid);
      }
      fetch(API + "/track", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({
          path: location.pathname,
          sessionId: sid,
          referrer: document.referrer,
          utm_source: U.utm_source || "",
          utm_medium: U.utm_medium || "",
          utm_campaign: U.utm_campaign || "",
          fbclid: U.fbclid || "",
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {}
    fbq("track", "ViewContent", { ...CONTENT, content_type: "product", currency: "INR", value: PRICES[1] });
  }, []);

  const fireAtc = useCallback((qq: number) => {
    if (atcSent.current[qq]) return;
    atcSent.current[qq] = true;
    fbq("track", "AddToCart", {
      ...CONTENT,
      content_type: "product",
      currency: "INR",
      value: PRICES[qq],
      contents: [{ id: "anti-addiction", quantity: qq }],
    });
  }, []);

  const openM = useCallback(() => {
    orderOpenRef.current = true;
    setOrderOpen(true);
    document.body.style.overflow = "hidden";
    if (!opened.current) {
      opened.current = true;
      fireAtc(formRef.current.qty);
      fbq("track", "InitiateCheckout", { value: PRICES[formRef.current.qty], currency: "INR", ...CONTENT });
    }
    setTimeout(() => fieldRefs.nm.current?.focus(), 320);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fireAtc]);

  const closeM = useCallback(() => {
    orderOpenRef.current = false;
    setOrderOpen(false);
    document.body.style.overflow = "";
  }, []);

  function selectPack(n: number) {
    setQty(n);
    fireAtc(n);
  }

  /* Abandoned-cart lead: sent once, 900 ms after a full 10-digit mobile number is typed. */
  function lead(m: string) {
    if (leadTimer.current) clearTimeout(leadTimer.current);
    if (m.length !== 10 || leadSent.current) return;
    leadTimer.current = setTimeout(() => {
      leadSent.current = true;
      const f = formRef.current;
      fetch(API + "/lead", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({
          mobile: m,
          name: f.name,
          address: (f.address + " " + f.pin).trim(),
          qty: f.qty,
          utm: utm.current,
          fbp: ck("_fbp"),
          fbc: ck("_fbc"),
        }),
      })
        .then((r) => r.json())
        .then((j) => {
          if (j && j.ok) fbq("track", "Lead", { value: j.amount, currency: "INR", ...CONTENT }, { eventID: j.event_id });
        })
        .catch(() => {});
    }, 900);
  }

  function onMobile(v: string) {
    const n = typingMobile(v);
    setMobile(n);
    lead(n);
  }

  function fail(id: Field, msg: string) {
    setErrors({ ...NO_ERRORS, [id]: msg });
    const el = fieldRefs[id].current;
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function submit() {
    const nm = name.trim();
    const m = nm10(mobile);
    const pc = pin;
    const ad = address.trim();
    setMobile(m);
    setErrors(NO_ERRORS);
    setFormError("");
    if (nm.length < 2) return fail("nm", "कृपया अपना पूरा नाम लिखें");
    if (!/^[6-9][0-9]{9}$/.test(m)) return fail("mb", "सही 10 अंकों का मोबाइल नंबर लिखें");
    if (!/^[0-9]{6}$/.test(pc)) return fail("pin", "सही 6 अंकों का पिनकोड लिखें");
    if (ad.length < 8) return fail("ad", "कृपया पूरा पता लिखें");

    setSending(true);
    fetch(API, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        name: nm,
        mobile: m,
        address: ad + ", " + pc,
        qty,
        utm: utm.current,
        fbp: ck("_fbp"),
        fbc: ck("_fbc"),
      }),
    })
      .then((r) => r.json())
      .then((j) => {
        if (j && j.ok) {
          fbq(
            "track",
            "Purchase",
            { value: j.amount, currency: "INR", ...CONTENT, num_items: j.qty },
            { eventID: j.event_id }
          );
          const qq = j.qty || qty;
          setSuccess({
            name: "धन्यवाद " + nm + " जी 🙏",
            pack: LABELS[qq] + " — ₹" + (j.amount || PRICES[qty]),
            id: j.order_code || j.order_name || "PH" + String(Date.now()).slice(-8),
          });
          if (sheetRef.current) sheetRef.current.scrollTop = 0;
        } else {
          setSending(false);
          setFormError((j && j.error) || "कुछ गड़बड़ हुई, कृपया दोबारा कोशिश करें।");
        }
      })
      .catch(() => {
        setSending(false);
        setFormError("नेटवर्क समस्या। कृपया दोबारा कोशिश करें।");
      });
  }

  /* Exit-intent + scroll CTA.
     Armed at 45% scroll. Mobile: opens on scrolling back up 80px after that.
     Desktop: opens at 70% scroll or when the mouse leaves through the top.
     Both: opens when the tab is hidden. Once per session only. */
  useEffect(() => {
    const KEY = "_pk_exit_cta_shown";
    const TH = 0.45;
    const UP = 80;
    if (sessionStorage.getItem(KEY) === "1") return;
    let lastY = 0;
    let armed = false;
    const isMobile = window.matchMedia("(max-width: 991px)").matches;

    function show() {
      if (sessionStorage.getItem(KEY) === "1") return;
      if (orderOpenRef.current) return;
      sessionStorage.setItem(KEY, "1");
      setExitOpen(true);
      document.body.style.overflow = "hidden";
    }
    function onScroll() {
      const y = window.scrollY;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = h > 0 ? y / h : 0;
      if (!armed && ratio >= TH) armed = true;
      if (isMobile && armed && lastY - y > UP) show();
      lastY = y;
      if (!isMobile && armed && ratio >= 0.7) show();
    }
    function onLeave(e: MouseEvent) {
      if (isMobile || !armed) return;
      const rt = e.relatedTarget as Node | null;
      if (e.clientY <= 0 && (rt === null || (rt && rt.nodeName === "HTML"))) show();
    }
    function onVis() {
      if (armed && document.visibilityState === "hidden") show();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  function hideExit() {
    setExitOpen(false);
    document.body.style.overflow = "";
  }

  /* "Contact" event whenever any phone number is tapped. */
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const t = e.target as Element | null;
      const a = t && t.closest ? t.closest('a[href^="tel:"]') : null;
      if (!a) return;
      try {
        fbq("track", "Contact", { content_name: "Anti Addiction", content_category: "phone_call" });
      } catch {}
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  const amount = PRICES[qty];
  const orderBtn = (
    <button className="cta ob" onClick={openM}>
      अभी ऑर्डर करें · ₹1470 · COD
    </button>
  );

  return (
    <>
      <div className="top">🚚 पूरे भारत में COD डिलीवरी • आज ऑर्डर पर ₹630 की बचत</div>

      <nav className="nav">
        <div className="w">
          <div className="brand">
            RRR HERBS<small>आयुर्वेदिक हर्बल सपोर्ट</small>
          </div>
        </div>
      </nav>

      <header>
        <div className="w">
          <div className="pill">100% आयुर्वेदिक · नो एडिक्शन पाउडर</div>
          <h1>
            गुटखा, तंबाकू, बीड़ी, सिगरेट व शराब की <span className="hl">आदत कम करने</span> में आयुर्वेदिक सहायता
          </h1>
          <p className="hsub">
            छोड़ना चाहते हैं, पर हर बार तलब जीत जाती है? नशे की तलब कम करने में सहायक हर्बल प्रोग्राम — नो एडिक्शन
            पाउडर। घर बैठे, COD पर।
          </p>
          <div className="hbox">
            <img
              src="/assets/no-addiction-powder.jpg"
              alt="NO ADDICTION Powder — आयुर्वेदिक हर्बल सपोर्ट"
              width={800}
              height={852}
              fetchPriority="high"
            />
          </div>
          <div className="pbox">
            <div className="ttl">हर्बल सपोर्ट प्रोग्राम — नो एडिक्शन पाउडर</div>
            <div className="row">
              <span className="mrp">₹2100</span>
              <span className="now">₹1470</span>
            </div>
            <div className="save">आज के ऑर्डर पर ₹630 की सीधी बचत</div>
          </div>
          <div style={{ marginTop: 13 }}>
            {orderBtn}
            <div className="under" style={{ color: "#dfeae0" }}>
              पैसे डिलीवरी पर — एडवांस नहीं
            </div>
          </div>
        </div>
      </header>

      <section className="w">
        <div className="grid4">
          <div className="badge">
            <div className="e">🌿</div>
            <b>100% आयुर्वेदिक</b>
            <span>प्राकृतिक जड़ी-बूटियाँ</span>
          </div>
          <div className="badge">
            <div className="e">💵</div>
            <b>कैश ऑन डिलीवरी</b>
            <span>डिलीवरी पर भुगतान</span>
          </div>
          <div className="badge">
            <div className="e">🔒</div>
            <b>गोपनीय पैकिंग</b>
            <span>बाहर कुछ नहीं लिखा</span>
          </div>
          <div className="badge">
            <div className="e">🏥</div>
            <b>RRR HERBS सपोर्ट</b>
            <span>दवाइयाँ व सहायता</span>
          </div>
        </div>
      </section>

      <section className="alt">
        <div className="w">
          <h2>क्या आप भी इनसे रोज़ जूझते हैं?</h2>
          <p className="lead">अगर इनमें से कुछ भी आपके या आपके किसी अपने के साथ है, तो आप अकेले नहीं हैं।</p>
          <div className="pain">
            <div className="e">😣</div>
            <p>दिन में कई बार तलब उठती है और खुद पर काबू नहीं रहता</p>
          </div>
          <div className="pain">
            <div className="e">🙈</div>
            <p>बच्चों और परिवार के सामने शर्मिंदगी महसूस होती है</p>
          </div>
          <div className="pain">
            <div className="e">💸</div>
            <p>हर दिन का खर्च चुपचाप बढ़ता ही जा रहा है</p>
          </div>
          <div className="pain">
            <div className="e">🔁</div>
            <p>छोड़ना चाहते हैं, पर हर बार तलब जीत जाती है</p>
          </div>
          <div style={{ marginTop: 15 }}>{orderBtn}</div>
        </div>
      </section>

      <section className="w">
        <h2>यह प्रोग्राम कैसे सहायता करता है</h2>
        <ul className="ul" style={{ marginTop: 12 }}>
          <li>नशे की तीव्र इच्छा (तलब) को कम करने में सहायक</li>
          <li>बार-बार सेवन की इच्छा को नियंत्रित करने में मददगार</li>
          <li>मन को शांत-स्थिर और शरीर को संतुलित रखने में सहायक</li>
          <li>बेचैनी, घबराहट और चिड़चिड़ापन कम करने में मददगार</li>
          <li>लिवर व पाचन की प्राकृतिक कार्यक्षमता को सहारा देने में सहायक</li>
          <li>100% आयुर्वेदिक जड़ी-बूटियों से निर्मित विशेष फ़ॉर्मूला</li>
          <li>परिवार के सहयोग से नशा छोड़ने की राह आसान बनाने में मददगार</li>
          <li>हज़ारों परिवारों का भरोसेमंद विकल्प</li>
        </ul>
        <div className="hbox" style={{ border: "1px solid var(--line)" }}>
          <video
            src="/assets/no-addiction-podcast-video.mp4"
            poster="/assets/no-addiction-podcast-video-poster.jpg"
            aria-label="पुरानी आदतों से बाहर निकलना मुश्किल क्यों होता है — वीडियो"
            width={720}
            height={1280}
            controls
            playsInline
            preload="none"
          />
        </div>
      </section>

      <section className="alt">
        <div className="w">
          <h2>किन-किन की आदत में सहायक</h2>
          <p className="lead">
            यदि आप या आपका कोई अपना इनमें से किसी आदत को कम करना चाहता है, तो यह प्रोग्राम सहायता कर सकता है।
          </p>
          <div className="chips2">
            <span>गुटखा</span>
            <span>तंबाकू</span>
            <span>बीड़ी</span>
            <span>सिगरेट</span>
            <span>खैनी</span>
            <span>शराब</span>
            <span>व अन्य नशे की आदत</span>
          </div>
          <div style={{ marginTop: 16 }}>{orderBtn}</div>
        </div>
      </section>

      <section className="w desc">
        <h2>उत्पाद का विवरण</h2>
        <p className="lead" style={{ fontWeight: 800, color: "var(--g)", fontSize: 15 }}>
          नो एडिक्शन पाउडर
        </p>
        <p>
          गुटखा, तंबाकू, बीड़ी, सिगरेट या शराब जैसी नशे की आदत धीरे-धीरे व्यक्ति के शरीर, मन और परिवार को प्रभावित
          करती है। लत बढ़ने पर व्यक्ति बार-बार उसी चीज़ की इच्छा महसूस करता है और उसके बिना बेचैनी, तनाव तथा
          चिड़चिड़ापन महसूस कर सकता है।
        </p>
        <p>
          यह हर्बल सपोर्ट प्रोग्राम आयुर्वेदिक जड़ी-बूटियों से तैयार एक विशेष हर्बल फ़ॉर्मूला है, जो नशे की तलब को
          कम करने और शरीर को अंदर से सहारा देने में सहायक माना जाता है। यह शरीर-मन को प्राकृतिक रूप से संतुलित रखने
          में मदद करता है।
        </p>
        <p>
          नियमित उपयोग के साथ यह मानसिक तनाव कम करने और स्वस्थ जीवनशैली अपनाने में सहायता कर सकता है। यह उन लोगों
          के लिए उपयोगी विकल्प है जो नशे की आदत से दूरी बनाकर एक बेहतर जीवन की ओर बढ़ना चाहते हैं।
        </p>
        <div className="hbox" style={{ border: "1px solid var(--line)" }}>
          <img
            src="/assets/no-addiction-powder-before-after.jpg"
            alt="नो एडिक्शन पाउडर — पहले और बाद में"
            width={900}
            height={1200}
            loading="lazy"
          />
        </div>
      </section>

      <section className="alt">
        <div className="w">
          <h2>आसान हर्बल प्रोग्राम</h2>
          <p className="lead">आसान तरीका जो आपकी दिनचर्या में बिना झंझट फ़िट हो जाए।</p>
          <div className="step">
            <div className="num">1</div>
            <div>
              <b>नो एडिक्शन पाउडर</b>
              <br />
              <span>शरीर और मन को संतुलित रखने तथा नशे की तलब और आदत पर नियंत्रण बनाने में सहायक।</span>
            </div>
          </div>
          <div className="step">
            <div className="num">2</div>
            <div>
              <b>नियमित इस्तेमाल</b>
              <br />
              <span>रोज़ बताए तरीके से लें — निरंतरता ही सबसे बड़ी कुंजी है।</span>
            </div>
          </div>
          <div className="hbox" style={{ background: "#fff", border: "1px solid var(--line)" }}>
            <video
              src="/assets/no-addiction-powder-video.mp4"
              poster="/assets/no-addiction-powder-video-poster.jpg"
              aria-label="नो एडिक्शन पाउडर — वीडियो"
              width={478}
              height={850}
              controls
              playsInline
              preload="none"
            />
          </div>
        </div>
      </section>

      <section className="w">
        <h2>मुख्य आयुर्वेदिक घटक</h2>
        <p className="lead">100% आयुर्वेदिक जड़ी-बूटियों से निर्मित विशेष फ़ॉर्मूला।</p>
        <div className="herbs">
          <span>🌿 ब्राह्मी</span>
          <span>🌿 अश्वगंधा</span>
          <span>🌿 जटामांसी</span>
          <span>🌿 शंखपुष्पी</span>
          <span>🌿 तुलसी</span>
          <span>🌿 पुदीना फ्लेवर</span>
          <span>🌿 वेजिटेबल ग्लिसरीन</span>
          <span>🌿 शुद्ध जल</span>
        </div>
      </section>

      <section className="alt">
        <div className="w">
          <h2>यह प्रोग्राम क्यों चुनें?</h2>
          <div className="card">
            <b style={{ fontSize: 15.5, color: "var(--g)" }}>हर्बल सपोर्ट प्रोग्राम पैक</b>
            <p style={{ fontSize: 14, color: "#374151", margin: "8px 0 12px" }}>
              यदि आपके परिवार का कोई सदस्य गुटखा, तंबाकू, सिगरेट या शराब की आदत से परेशान है, तो यह आयुर्वेदिक
              फ़ॉर्मूला एक सहायक विकल्प हो सकता है। ब्राह्मी, अश्वगंधा, जटामांसी, शंखपुष्पी और तुलसी जैसी जड़ी-बूटियाँ
              शरीर और मन को संतुलित रखने में मदद करती हैं।
            </p>
            <ul className="ul">
              <li>100% आयुर्वेदिक फ़ॉर्मूला</li>
              <li>कैश ऑन डिलीवरी उपलब्ध</li>
              <li>पूरे भारत में डिलीवरी</li>
              <li>RRR HERBS द्वारा सपोर्ट</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="w">
        <div className="offer">
          <span className="lbl">सीमित समय का ऑफ़र</span>
          <div style={{ fontSize: 17, fontWeight: 800 }}>पूरा प्रोग्राम सिर्फ़ ₹1470</div>
          <div
            className="row"
            style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 9, margin: "6px 0 3px" }}
          >
            <span className="mrp">₹2100</span>
            <span className="now">₹1470</span>
          </div>
          <div style={{ fontSize: 12.5, opacity: 0.92, marginBottom: 13 }}>
            आज ऑर्डर पर ₹630 की छूट · नो एडिक्शन पाउडर · COD · पूरे भारत
          </div>
          <button className="cta gold ob" onClick={openM}>
            अभी ऑर्डर करें (COD)
          </button>
          <div style={{ fontSize: 11.5, opacity: 0.85, marginTop: 7 }}>नाम, मोबाइल, पता भरें — बस इतना</div>
        </div>
      </section>

      <section className="alt">
        <div className="w">
          <h2>लोग क्या कह रहे हैं</h2>
          <div className="rev">
            <div className="stars">★★★★★</div>
            <p>“कई बार छोड़ने की कोशिश की थी। इस प्रोग्राम से धीरे-धीरे तलब कम हुई, अब काफ़ी फ़र्क लगता है।”</p>
            <div className="who">— सुरेश, हरियाणा</div>
          </div>
          <div className="rev">
            <div className="stars">★★★★★</div>
            <p>“घर बैठे COD पर मिल गया, किसी को बताना नहीं पड़ा। पैकिंग भी सादी थी।”</p>
            <div className="who">— रमेश, राजस्थान</div>
          </div>
          <div className="rev">
            <div className="stars">★★★★☆</div>
            <p>“पति की गुटखे की आदत के लिए मंगवाया। नियमित लेने पर असर दिखा।”</p>
            <div className="who">— पूजा, पंजाब</div>
          </div>
        </div>
      </section>

      <section className="w">
        <h2>अक्सर पूछे जाने वाले सवाल</h2>
        <div className="faq">
          <b>क्या पैसे पहले देने होंगे?</b>
          <p>नहीं। यह कैश ऑन डिलीवरी है — पैसे डिलीवरी के समय, आपके घर पर देने हैं। कोई एडवांस नहीं।</p>
        </div>
        <div className="faq">
          <b>डिलीवरी में कितना समय लगेगा?</b>
          <p>आमतौर पर 4–7 कार्यदिवस, आपके पिनकोड पर निर्भर करता है।</p>
        </div>
        <div className="faq">
          <b>क्या यह किसी गंभीर नशे का इलाज है?</b>
          <p>
            नहीं। यह तलब/आदत कम करने में सहायक आयुर्वेदिक सपोर्ट है, इलाज नहीं। गंभीर निर्भरता में योग्य चिकित्सक से
            इलाज ज़रूरी है।
          </p>
        </div>
        <div className="faq">
          <b>कैसे इस्तेमाल करें?</b>
          <p>नो एडिक्शन पाउडर — पैक पर बताए गए तरीके से रोज़ लें। निरंतरता ही सबसे बड़ी कुंजी है।</p>
        </div>
        <div className="faq">
          <b>पैकिंग पर क्या लिखा होगा?</b>
          <p>पैकिंग पूरी तरह गोपनीय होती है — बाहर से कुछ पता नहीं चलता।</p>
        </div>
        <div className="support">
          <div style={{ fontSize: 12.5, color: "var(--mut)", fontWeight: 700 }}>ऑर्डर या सहायता के लिए</div>
          <a className="n ns-call" href={PHONE_HREF}>
            📞 {PHONE_TEXT}
          </a>
          <div style={{ fontSize: 11.5, color: "var(--mut)" }}>सुबह 9 से रात 9 बजे तक</div>
        </div>
        <p className="tiny">
          <b>अस्वीकरण:</b> यह उत्पाद किसी रोग या नशे का इलाज होने का दावा नहीं करता। यह तलब/आदत कम करने में सहायक
          आयुर्वेदिक सपोर्ट है। परिणाम व्यक्ति के अनुसार अलग हो सकते हैं। शराब, अफीम/ओपिओइड या मेडिकल नशे जैसी गंभीर
          निर्भरता में योग्य चिकित्सक / de-addiction विशेषज्ञ से इलाज ज़रूरी है — यह उसका विकल्प नहीं। गर्भवती व
          स्तनपान कराने वाली महिलाएँ, 18 वर्ष से कम आयु के व्यक्ति तथा पहले से किसी बीमारी की दवा ले रहे लोग उपयोग से
          पहले चिकित्सक से परामर्श करें।
        </p>
      </section>

      <footer>
        <div className="w">
          <b style={{ fontSize: 14 }}>RRR HERBS</b>
          <br />
          RRR HERBS द्वारा सपोर्ट · ऑर्डर:{" "}
          <a className="ns-call" href={PHONE_HREF}>
            📞 {PHONE_TEXT}
          </a>
        </div>
      </footer>

      <div className="sticky">
        <div className="w">
          <button className="cta sm ob" onClick={openM}>
            🔥 COD ऑर्डर करें – ₹<span className="amtx">{amount}</span>
          </button>
        </div>
      </div>

      {/* Exit-intent popup */}
      <div
        className={"eov" + (exitOpen ? " on" : "")}
        id="eov"
        onClick={(e) => {
          if (e.target === e.currentTarget) hideExit();
        }}
      >
        <div className="ecard" role="dialog" aria-modal="true">
          <button className="ex" id="eclose" aria-label="बंद करें" onClick={hideExit}>
            ✕
          </button>
          <div className="em">🌿</div>
          <h3>रुकिए — आज का ऑफ़र छूट रहा है</h3>
          <p>नो एडिक्शन पाउडर का पूरा प्रोग्राम, आज ₹630 की छूट के साथ। पैसे डिलीवरी पर।</p>
          <div className="pr">
            <span className="m">₹2100</span>
            <span className="n">₹1470</span>
          </div>
          <button
            className="cta ob"
            id="eorder"
            onClick={() => {
              hideExit();
              openM();
            }}
          >
            अभी ऑर्डर करें (COD)
          </button>
          <button className="later" id="elater" onClick={hideExit}>
            अभी नहीं
          </button>
        </div>
      </div>

      {/* COD order sheet */}
      <div
        className={"ov" + (orderOpen ? " on" : "")}
        id="ov"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeM();
        }}
      >
        <div className="sheet" role="dialog" aria-modal="true" ref={sheetRef}>
          <div className="sh">
            <b>COD ऑर्डर फ़ॉर्म</b>
            <small>पैसा डिलीवरी पर · कोई एडवांस नहीं</small>
            <button className="x" id="xb" aria-label="बंद करें" onClick={closeM}>
              ✕
            </button>
          </div>

          <div className="body" id="formBody" style={{ display: success ? "none" : undefined }}>
            <div className="packs">
              <label className={"opt" + (qty === 1 ? " sel" : "")} data-q="1">
                <input type="radio" name="q" value="1" checked={qty === 1} onChange={() => selectPack(1)} />
                <span className="oname">1 सेट</span>
                <span className="osub">1 महीना</span>
                <span className="omrp">₹2100</span>
                <span className="oprice">₹1470</span>
                <span className="osave">बचत ₹630</span>
              </label>
              <label className={"opt" + (qty === 2 ? " sel" : "")} data-q="2">
                <input type="radio" name="q" value="2" checked={qty === 2} onChange={() => selectPack(2)} />
                <span className="rib">बचत ₹1500</span>
                <span className="oname">2 सेट</span>
                <span className="osub">2 महीने</span>
                <span className="omrp">₹4200</span>
                <span className="oprice">₹2700</span>
                <span className="osave">बचत ₹1500</span>
              </label>
              <label className={"opt" + (qty === 3 ? " sel" : "")} data-q="3">
                <input type="radio" name="q" value="3" checked={qty === 3} onChange={() => selectPack(3)} />
                <span className="rib">सबसे बेहतर</span>
                <span className="oname">3 महीने</span>
                <span className="osub">पूरा कोर्स</span>
                <span className="omrp">₹6300</span>
                <span className="oprice">₹3900</span>
                <span className="osave">बचत ₹2400</span>
              </label>
            </div>

            <label className="f" htmlFor="nm">
              आपका नाम *
            </label>
            <input
              className="f"
              id="nm"
              type="text"
              autoComplete="name"
              placeholder="पूरा नाम"
              ref={fieldRefs.nm}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="fe" id="e_nm" style={{ display: errors.nm ? "block" : "none" }}>
              {errors.nm}
            </div>

            <div className="two">
              <div>
                <label className="f" htmlFor="mb">
                  मोबाइल नंबर *
                </label>
                <input
                  className="f"
                  id="mb"
                  type="tel"
                  inputMode="numeric"
                  maxLength={16}
                  autoComplete="tel"
                  placeholder="10 अंक"
                  ref={fieldRefs.mb}
                  value={mobile}
                  onChange={(e) => onMobile(e.target.value)}
                  onBlur={(e) => onMobile(e.target.value)}
                />
                <div className="fe" id="e_mb" style={{ display: errors.mb ? "block" : "none" }}>
                  {errors.mb}
                </div>
              </div>
              <div>
                <label className="f" htmlFor="pin">
                  पिनकोड *
                </label>
                <input
                  className="f"
                  id="pin"
                  type="tel"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="postal-code"
                  placeholder="6 अंक"
                  ref={fieldRefs.pin}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
                />
                <div className="fe" id="e_pin" style={{ display: errors.pin ? "block" : "none" }}>
                  {errors.pin}
                </div>
              </div>
            </div>

            <label className="f" htmlFor="ad">
              पूरा पता *
            </label>
            <textarea
              className="f"
              id="ad"
              autoComplete="street-address"
              placeholder="मकान नं., गली, गाँव/शहर, ज़िला, राज्य"
              ref={fieldRefs.ad}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <div className="fe" id="e_ad" style={{ display: errors.ad ? "block" : "none" }}>
              {errors.ad}
            </div>

            <div className="tot">
              <span className="l">कुल राशि (COD)</span>
              <span className="v">
                ₹<span className="amtx">{amount}</span>
              </span>
            </div>
            <div className="err" id="er" style={{ display: formError ? "block" : "none" }}>
              {formError}
            </div>
            <button className="cta" id="sb" style={{ marginTop: 10 }} disabled={sending} onClick={submit}>
              {sending ? "भेजा जा रहा है…" : SUBMIT_TEXT}
            </button>
            <div className="trust2">
              <span>📦 गोपनीय पैकिंग</span>
              <span>💰 पैसा डिलीवरी पर</span>
              <span>🔄 7-दिन गारंटी</span>
            </div>
          </div>

          <div className="ok" id="okBody" style={{ display: success ? "block" : "none" }}>
            <div className="tick">✓</div>
            <h2 style={{ color: "var(--g)", fontWeight: 900 }}>ऑर्डर कन्फर्म! 🎉</h2>
            <p id="okName" style={{ fontSize: 15.5, fontWeight: 800, marginBottom: 4 }}>
              {success?.name}
            </p>
            <p style={{ fontSize: 14, color: "#374151", marginBottom: 10 }}>
              आपका COD ऑर्डर सफलतापूर्वक प्राप्त हो गया है।
            </p>
            <div
              style={{
                display: "inline-block",
                background: "#f0f9f1",
                border: "1px solid rgba(57,89,61,.2)",
                borderRadius: 10,
                padding: "6px 16px",
                marginBottom: 10,
              }}
            >
              <strong id="okPack" style={{ fontSize: 15 }}>
                {success?.pack}
              </strong>
            </div>
            <div className="oid">
              ऑर्डर आईडी: <b id="okId">{success?.id || "—"}</b>
            </div>
            <div className="info">
              <p>
                📞 हमारी टीम आज या अगले कार्यदिवस में आपके दिए गए मोबाइल नंबर पर ऑर्डर की पुष्टि के लिए कॉल करेगी।
                कृपया अपना फ़ोन उपलब्ध रखें।
              </p>
            </div>
            <p className="lft">📦 ऑर्डर पुष्टि होने के बाद ही आपका ऑर्डर पैक करके भेजा जाएगा।</p>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 14,
                flexWrap: "wrap",
                fontSize: 12.5,
                color: "var(--g)",
                fontWeight: 700,
                marginBottom: 8,
              }}
            >
              <span>📦 गोपनीय पैकिंग</span>
              <span>🛡️ ट्रैकिंग SMS पर</span>
            </div>
            <div style={{ textAlign: "center", fontSize: 13, color: "var(--g)", fontWeight: 800, marginBottom: 12 }}>
              🔄 7 दिन की मनी बैक गारंटी
            </div>
            <button className="cta gold" id="okClose" onClick={closeM}>
              ठीक है ✓
            </button>
            <p style={{ fontSize: 11, color: "var(--mut)", marginTop: 10, lineHeight: 1.45 }}>
              यदि हमारी कॉल छूट जाए, तो इसी नंबर पर वापस कॉल कर सकते हैं।
            </p>
            <p style={{ fontSize: 10.5, color: "var(--mut)", marginTop: 6, lineHeight: 1.4 }}>
              ☎️ कोई भी सवाल हो तो कॉल करें:{" "}
              <a className="ns-call" href={PHONE_HREF}>
                {PHONE_TEXT}
              </a>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
