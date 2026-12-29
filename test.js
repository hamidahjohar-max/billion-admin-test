"use strict";

const status = document.getElementById("status");
const form = document.getElementById("form");
const recoveryForm = document.getElementById("recovery");
const hash = new URLSearchParams(location.hash.slice(1));
const isRecovery = hash.get("type") === "recovery";
let challenge = "";
let widget;

if (!window.supabase || !window.turnstile) {
  status.textContent = "Pustaka log masuk atau CAPTCHA tidak dapat dimuatkan. Muat semula halaman.";
} else {
  const client = window.supabase.createClient(
    "https://stfdyaraqutzgdxvqwmt.supabase.co",
    "sb_publishable_44fimXTU-hWYRJfvGyRK3w_e9-d_rWk",
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: true } }
  );
  if (hash.has("error")) {
    status.textContent = "Pautan tidak sah atau telah tamat tempoh. Minta e-mel reset baharu.";
  }
  if (isRecovery) {
    form.hidden = true;
    client.auth.getSession().then(({ data, error }) => {
      if (error || !data.session) {
        status.textContent = "Pautan reset tidak sah atau telah tamat tempoh. Minta e-mel baharu.";
        form.hidden = false;
        return;
      }
      recoveryForm.hidden = false;
      status.textContent = "Tetapkan kata laluan baharu untuk akaun ujian.";
    }).catch(() => {
      status.textContent = "Pautan reset tidak dapat disahkan. Sila cuba lagi.";
      form.hidden = false;
    });
  }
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

  document.getElementById("forgot").addEventListener("click", async (event) => {
    const email = document.getElementById("email");
    if (!email.reportValidity()) return;
    if (!challenge) {
      status.textContent = "Selesaikan semakan keselamatan dahulu.";
      return;
    }
    const button = event.currentTarget;
    const captchaToken = challenge;
    challenge = "";
    button.disabled = true;
    try {
      const { error } = await client.auth.resetPasswordForEmail(email.value.trim(), {
        redirectTo: `${location.origin}${location.pathname}`,
        captchaToken
      });
      status.textContent = error
        ? "Permintaan reset gagal. Cuba lagi atau semak tetapan e-mel ujian."
        : "Jika akaun wujud, semak e-mel dan folder spam untuk pautan reset.";
    } catch {
      status.textContent = "Permintaan reset tidak dapat diproses. Sila cuba lagi.";
    } finally {
      window.turnstile.reset(widget);
      button.disabled = false;
    }
  });

  recoveryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = document.getElementById("new-password");
    const confirmation = document.getElementById("confirm-password");
    if (password.value !== confirmation.value) {
      status.textContent = "Kata laluan tidak sepadan.";
      return;
    }
    const button = recoveryForm.querySelector("button");
    button.disabled = true;
    try {
      const { error } = await client.auth.updateUser({ password: password.value });
      if (error) {
        status.textContent = "Kata laluan tidak dapat disimpan. Semak dasar kata laluan projek ujian.";
        return;
      }
      const { error: signOutError } = await client.auth.signOut({ scope: "local" });
      recoveryForm.hidden = true;
      form.hidden = false;
      status.textContent = signOutError
        ? "Kata laluan disimpan, tetapi log keluar gagal. Tutup tab ini."
        : "Kata laluan ujian disimpan. Cuba log masuk semula.";
    } catch {
      status.textContent = "Kata laluan tidak dapat disimpan. Sila cuba lagi.";
    } finally {
      password.value = "";
      confirmation.value = "";
      button.disabled = false;
    }
  });
}
