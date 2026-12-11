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


// Keep the audio owner alive while the visitor moves from the invitation to the tree.
const invitation = document.querySelector(".invitation");
let treeFrame;

function syncTreeScene() {
  const showTree = new URLSearchParams(location.search).get("scene") === "tree";
  invitation.hidden = showTree;
  document.title = showTree ? "Have a Merry Birthday" : "A Christmas Birthday";

  if (showTree) {
    if (!treeFrame) {
      treeFrame = document.createElement("iframe");
      treeFrame.className = "birthday-tree-frame";
      treeFrame.title = "Have a merry birthday";
      treeFrame.src = "tree.html?embedded=1";
      document.body.append(treeFrame);
    }
    treeFrame.focus();
  } else if (treeFrame) {
    treeFrame.remove();
    treeFrame = undefined;
    (result.hidden ? yes : document.querySelector("#continue")).focus();
  }
}

document.addEventListener("click", event => {
  const link = event.target.closest('a[href="tree.html"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  const url = new URL(location.href);
  url.searchParams.set("scene", "tree");
  history.pushState(null, "", url);
  syncTreeScene();
});

addEventListener("popstate", syncTreeScene);
syncTreeScene();
