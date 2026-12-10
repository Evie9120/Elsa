const question = document.querySelector("#question");
const loading = document.querySelector("#loading");
const result = document.querySelector("#result");
const yes = document.querySelector("#yes");
const no = document.querySelector("#no");
const tease = document.querySelector("#tease");

no.addEventListener("pointerenter", (event) => {
  if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  no.classList.toggle("dodge");
});

no.addEventListener("click", () => {
  tease.textContent = "The tree has a little surprise for you either way.";
  if (tease.nextElementSibling) return;
  const link = document.createElement("a");
  link.href = "tree.html";
  link.textContent = "See the Christmas tree";
  link.className = "pill secondary";
  tease.after(link);
});

yes.addEventListener("click", () => {
  question.hidden = true;
  loading.hidden = false;
  const delay = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1200;
  setTimeout(() => {
    loading.hidden = true;
    result.hidden = false;
    document.querySelector("#continue").focus();
  }, delay);
});

