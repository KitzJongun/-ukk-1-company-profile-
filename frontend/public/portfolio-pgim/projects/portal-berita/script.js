// Menampilkan jam digital di topbar.
const elemenJam = document.getElementById("jam");

function perbaruiJam() {
  if (!elemenJam) {
    return;
  }

  elemenJam.textContent = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

perbaruiJam();
setInterval(perbaruiJam, 1000);
