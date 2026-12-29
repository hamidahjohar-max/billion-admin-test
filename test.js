"use strict";

const status = document.getElementById("status");
const form = document.getElementById("form");
let challenge = "";
let widget;

if (!window.supabase || !window.turnstile) {
  status.textContent = "Pustaka log masuk atau CAPTCHA tidak dapat dimuatkan. Muat semula halaman.";
} else {
  const client = window.supabase.createClient(
    "https://stfdyaraqutzgdxvqwmt.supabase.co",
    "sb_publishable_44fimXTU-hWYRJfvGyRK3w_e9-d_rWk",
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  );
  widget = window.turnstile.render("#captcha", {
    sitekey: "0x4AAAAAAHHk8vaiBsAvFFr3",
    callback(token) { challenge = token; },
    "expired-callback"() { challenge = ""; },
    "error-callback"() {
      challenge = "";
      status.textContent = "CAPTCHA gagal dimuatkan. Sila muat semula halaman.";
    }
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!challenge) {
      status.textContent = "Selesaikan semakan keselamatan dahulu.";
      return;
    }
    const button = form.querySelector("button");
    const captchaToken = challenge;
    challenge = "";
    button.disabled = true;
    status.textContent = "Sedang menguji...";
    try {
      const { error } = await client.auth.signInWithPassword({
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value,
        options: { captchaToken }
      });
      if (error) {
        status.textContent = "Ujian gagal. Semak akaun ujian, CAPTCHA dan tetapan Supabase.";
        return;
      }
      const { error: signOutError } = await client.auth.signOut({ scope: "local" });
      status.textContent = signOutError
        ? "Log masuk berjaya, tetapi log keluar gagal. Tutup tab ini."
        : "Ujian log masuk dan CAPTCHA berjaya. Anda telah log keluar.";
    } catch {
      status.textContent = "Ujian tidak dapat diproses. Semak sambungan internet.";
    } finally {
      document.getElementById("password").value = "";
      window.turnstile.reset(widget);
      button.disabled = false;
    }
  });
}
