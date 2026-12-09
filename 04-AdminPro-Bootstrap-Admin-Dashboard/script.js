document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.getElementById("sidebar");
  const toggle = document.getElementById("sidebarToggle");
  const toastElement = document.getElementById("appToast");
  const toast = new bootstrap.Toast(toastElement, { delay: 2600 });
  const toastMessage = document.getElementById("toastMessage");

  function notify(message) {
    toastMessage.textContent = message;
    toast.show();
  }

  toggle?.addEventListener("click", () => sidebar.classList.toggle("show"));
  document.addEventListener("click", (event) => {
    if (window.innerWidth < 992 && sidebar.classList.contains("show") &&
        !sidebar.contains(event.target) && !toggle.contains(event.target)) {
      sidebar.classList.remove("show");
    }
  });

  document.querySelectorAll(".sidebar .nav-link").forEach(link => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".sidebar .nav-link").forEach(item => item.classList.remove("active"));
      link.classList.add("active");
      if (window.innerWidth < 992) sidebar.classList.remove("show");
    });
  });

  // Search filters the recent orders table.
  const search = document.getElementById("globalSearch");
  search?.addEventListener("input", () => {
    const query = search.value.toLowerCase().trim();
    const rows = [...document.querySelectorAll("#ordersTable tbody tr")];
    let visible = 0;
    rows.forEach(row => {
      const match = row.textContent.toLowerCase().includes(query);
      row.classList.toggle("d-none", !match);
      if (match) visible++;
    });
    document.getElementById("emptyState").classList.toggle("d-none", visible !== 0);
  });

  document.getElementById("notificationBtn").addEventListener("click", () => notify("You are all caught up. No new notifications."));
  document.getElementById("upgradeBtn").addEventListener("click", () => notify("Plan details will be available soon."));
  document.getElementById("downloadReport").addEventListener("click", () => {
    const csv = "Order ID,Customer,Date,Amount,Status\n" +
      [...document.querySelectorAll("#ordersTable tbody tr:not(.d-none)")].map(row =>
        [...row.querySelectorAll("td")].map(cell => '"' + cell.innerText.replaceAll('"','""') + '"').join(",")
      ).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "admin-dashboard-orders.csv"; anchor.click();
    URL.revokeObjectURL(url);
    notify("Orders report downloaded as CSV.");
  });

  // Revenue analytics chart.
  const revenueCtx = document.getElementById("revenueChart");
  const revenueChart = new Chart(revenueCtx, {
    type: "line",
    data: {
      labels: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      datasets: [{
        label: "Revenue",
        data: [18500, 22500, 19800, 31000, 27500, 36500, 42000],
        borderColor: "#38BDF8",
        backgroundColor: "rgba(56,189,248,.10)",
        borderWidth: 2.5, fill: true, tension: .4,
        pointRadius: 3, pointHoverRadius: 5,
        pointBackgroundColor: "#fff", pointBorderColor: "#0F172A", pointBorderWidth: 2
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => " ₹" + c.raw.toLocaleString("en-IN") } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: "#a0a5b5", font: { size: 10 } }, border: { display: false } },
        y: { beginAtZero: true, grid: { color: "#f0f1f6", drawBorder: false }, ticks: { color: "#a0a5b5", font: { size: 9 }, callback: value => "₹" + value/1000 + "k" }, border: { display: false } }
      }
    }
  });

  document.getElementById("chartPeriod").addEventListener("change", (event) => {
    const option = event.target.value;
    const data = option === "Last 30 days" ? [4200, 5100, 4800, 6200, 5900, 7300, 8100] :
      option === "This year" ? [15000, 18000, 22000, 20500, 27000, 33000, 42000] :
      [18500, 22500, 19800, 31000, 27500, 36500, 42000];
    revenueChart.data.datasets[0].data = data;
    revenueChart.update();
  });

  new Chart(document.getElementById("channelChart"), {
    type: "doughnut",
    data: { labels: ["Website", "Mobile app", "Marketplace"], datasets: [{ data: [52,31,17], backgroundColor: ["#0F172A","#38BDF8","#38BDF8"], borderWidth: 0, hoverOffset: 5 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: "76%", plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.label}: ${c.raw}%` } } } }
  });
});
