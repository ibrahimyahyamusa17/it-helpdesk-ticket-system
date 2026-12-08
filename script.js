const ticketForm = document.getElementById("ticket-form");
const statusFilter = document.getElementById("filter-status");
const ticketsList = document.getElementById("tickets-list");
const searchInput = document.getElementById("search-tickets");
const sortFilter = document.getElementById("sort-tickets");
const ticketModal = document.getElementById("ticket-modal");
const modalDetails = document.getElementById("modal-details");
const closeModal = document.getElementById("close-modal");
const exportBtn = document.getElementById("export-tickets");
const prevPage = document.getElementById("prev-page");
const nextPage = document.getElementById("next-page");
const pageInfo = document.getElementById("page-info");
const highTickets = document.getElementById("high-tickets");
const mediumTickets = document.getElementById("medium-tickets");
const lowTickets = document.getElementById("low-tickets");
const overdueTickets = document.getElementById("overdue-tickets");
const exportStatsBtn = document.getElementById("export-stats");
const activityList = document.getElementById("activity-list");
const clearActivityBtn = document.getElementById("clear-activity");
const themeToggle = document.getElementById("theme-toggle");
const toastContainer = document.getElementById("toast-container");

const tickets = JSON.parse(localStorage.getItem("tickets")) || [];

let currentPage = 1;
const ticketsPerPage = 5;

const saveTickets = () =>
  localStorage.setItem("tickets", JSON.stringify(tickets));

const updateDashboard = () => {
  document.getElementById("total-tickets").textContent = tickets.length;

  document.getElementById("open-tickets").textContent = tickets.filter(
    (ticket) => ticket.status === "Open",
  ).length;

  document.getElementById("progress-tickets").textContent = tickets.filter(
    (ticket) => ticket.status === "In Progress",
  ).length;

  document.getElementById("resolved-tickets").textContent = tickets.filter(
    (ticket) => ticket.status === "Resolved",
  ).length;

  highTickets.textContent = tickets.filter(
    (ticket) => ticket.priority === "High",
  ).length;

  mediumTickets.textContent = tickets.filter(
    (ticket) => ticket.priority === "Medium",
  ).length;

  lowTickets.textContent = tickets.filter(
    (ticket) => ticket.priority === "Low",
  ).length;

  const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;

  const overdueCount = tickets.filter((ticket) => {
    const createdAt = new Date(ticket.createdAt).getTime();

    return (
      ticket.status !== "Resolved" &&
      Number.isFinite(createdAt) &&
      createdAt < threeDaysAgo
    );
  }).length;

  overdueTickets.textContent = overdueCount;
};

function renderTickets() {
  ticketsList.replaceChildren();

  const selectedStatus = statusFilter.value;
  const searchTerm = searchInput.value.toLowerCase().trim();

  const filteredTickets = tickets.filter((ticket) => {
    const matchesStatus =
      selectedStatus === "All" || ticket.status === selectedStatus;

    const matchesSearch =
      ticket.title.toLowerCase().includes(searchTerm) ||
      ticket.name.toLowerCase().includes(searchTerm) ||
      ticket.description.toLowerCase().includes(searchTerm);

    return matchesStatus && matchesSearch;
  });

  if (sortFilter.value === "priority") {
    const priorityOrder = {
      High: 1,
      Medium: 2,
      Low: 3,
    };
    filteredTickets.sort((a, b) => {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }

  if (sortFilter.value === "newest") {
    filteredTickets.sort((a, b) => b.id - a.id);
  }

  if (sortFilter.value === "oldest") {
    filteredTickets.sort((a, b) => a.id - b.id);
  }

  const totalPages = Math.ceil(filteredTickets.length / ticketsPerPage);

  if (currentPage > totalPages) {
    currentPage = Math.max(1, totalPages);
  }

  const startIndex = (currentPage - 1) * ticketsPerPage;
  const endIndex = startIndex + ticketsPerPage;

  const paginatedTickets = filteredTickets.slice(startIndex, endIndex);

  paginatedTickets.forEach((ticket) => {
    const ticketCard = document.createElement("div");
    ticketCard.className = "ticket-card";

    const title = document.createElement("h3");
    title.textContent = ticket.title;

    const requester = document.createElement("p");
    requester.textContent = `Submitted by: ${ticket.name}`;

    const description = document.createElement("p");
    description.textContent = ticket.description;

    const priority = document.createElement("span");

    priority.textContent = ticket.priority;
    priority.className = `priority ${ticket.priority.toLowerCase()}`;

    const status = document.createElement("select");
    const statuses = ["Open", "In Progress", "Resolved"];
    statuses.forEach((item) => {
      const option = document.createElement("option");
      option.value = item;
      option.textContent = item;

      if (ticket.status === item) {
        option.selected = true;
      }
      status.appendChild(option);
    });
    status.value = ticket.status;

    status.addEventListener("change", () => {
      ticket.status = status.value;
      logActivity(
        `Ticket "${ticket.title}" status changed to ${ticket.status}`,
      );
      showToast("Ticket status updated!");
      renderTickets();
      updateDashboard();
      saveTickets();
    });

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "edit-btn";

    editBtn.addEventListener("click", () => {
      const newTitle = prompt("Enter new ticket title:", ticket.title);
      if (newTitle === null) return;

      const newDescription = prompt(
        "Enter the new description:",
        ticket.description,
      );

      if (newDescription === null) return;

      const newName = prompt("Enter the requester's name:", ticket.name);

      if (newName === null) return;

      if (!newTitle.trim() || !newDescription.trim() || !newName.trim()) {
        alert("All fields are required.");
        return;
      }

      ticket.title = newTitle.trim();
      ticket.description = newDescription.trim();
      ticket.name = newName.trim();

      logActivity(`Ticket "${ticket.title}" was updated`);
      showToast("Ticket updated successfully!");

      saveTickets();
      renderTickets();
    });

    const viewBtn = document.createElement("button");
    viewBtn.textContent = "View Details";
    viewBtn.classList.add("view-btn");

    const deleteBtn = document.createElement("button");

    deleteBtn.textContent = "Delete";
    deleteBtn.className = "delete-btn";

    ticketCard.append(
      title,
      requester,
      description,
      priority,
      status,
      viewBtn,
      editBtn,
      deleteBtn,
    );

    viewBtn.addEventListener("click", () => {
      modalDetails.replaceChildren();

      const timestamp = new Date(ticket.createdAt).getTime();

      const createdDate = Number.isFinite(timestamp)
        ? new Date(timestamp).toLocaleString()
        : "Date unavailable";

      const createDetail = (label, value) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = `${label}:`;
        paragraph.append(strong, ` ${value}`);

        return paragraph;
      };

      const createBadgeDetail = (label, value, className) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");
        const span = document.createElement("span");

        strong.textContent = `${label}:`;
        span.className = className;
        span.textContent = ` ${value}`;

        paragraph.append(strong, span);
        return paragraph;
      };

      modalDetails.append(
        createDetail("Title", ticket.title),
        createDetail("Description", ticket.description),
        createDetail("Requester", ticket.name),

        createBadgeDetail(
          "Priority",
          ticket.priority,
          `priority ${ticket.priority.toLowerCase()}`,
        ),

        createBadgeDetail(
          "Status",
          ticket.status,
          `status-badge ${ticket.status.toLowerCase().replace(" ", "-")}`,
        ),

        createDetail("Date Created", createdDate),
      );

      ticketModal.style.display = "flex";
    });

    deleteBtn.addEventListener("click", () => {
      const confirmDelete = confirm(
        "Are you sure you want to delete this ticket?",
      );

      if (confirmDelete) {
        const ticketIndex = tickets.findIndex((item) => item.id === ticket.id);
        logActivity(`Ticket "${tickets[ticketIndex].title}" was deleted`);
        tickets.splice(ticketIndex, 1);
        showToast("Ticket deleted successfully!");
        saveTickets();
        updateDashboard();
        renderTickets();
      }
    });

    ticketsList.appendChild(ticketCard);
  });

  pageInfo.textContent = `Page ${currentPage} of ${Math.max(1, totalPages)}`;

  prevPage.disabled = currentPage === 1;
  nextPage.disabled = currentPage >= totalPages;
}
prevPage.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    renderTickets();
  }
});

nextPage.addEventListener("click", () => {
  if (!nextPage.disabled) {
    currentPage++;
    renderTickets();
  }
});

let activities = JSON.parse(localStorage.getItem("activities")) || [];

function logActivity(message) {
  const activity = {
    message,
    date: new Date().toLocaleString(),
  };

  activities.unshift(activity);
  activities = activities.slice(0, 50);

  localStorage.setItem("activities", JSON.stringify(activities));

  renderActivities();
}

function renderActivities() {
  activityList.replaceChildren();
  if (activities.length === 0) {
    const message = document.createElement("li");
    message.textContent = "No recent activity yet.";
    activityList.appendChild(message);
    return;
  }
  activities.slice(0, 10).forEach((activity) => {
    const li = document.createElement("li");

    li.textContent = `${activity.message} - ${activity.date}`;

    activityList.appendChild(li);
  });
}

function applyTheme(theme) {
  document.body.classList.toggle("dark-mode", theme === "dark");

  themeToggle.textContent =
    theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode";

  localStorage.setItem("theme", theme);
}

themeToggle.addEventListener("click", () => {
  const currentTheme = localStorage.getItem("theme") || "light";

  const newTheme = currentTheme === "light" ? "dark" : "light";

  applyTheme(newTheme);
});

function showToast(message) {
  const toast = document.createElement("div");

  toast.className = "toast";
  toast.textContent = message;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

ticketForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("user-name").value.trim();
  const title = document.getElementById("issue-title").value.trim();
  const description = document.getElementById("issue-description").value.trim();
  const priority = document.getElementById("issue-priority").value;

  if (!name || !title || !description || !priority) {
    alert("Please complete all fields before submitting.");
    return;
  }

  const newTicket = {
    id: Date.now(),
    name,
    title,
    description,
    priority,
    status: "Open",
    createdAt: new Date().toISOString(),
  };

  tickets.push(newTicket);
  logActivity(`Ticket "${newTicket.title}" was created`);
  showToast("Ticket created successfully!");
  saveTickets();

  updateDashboard();
  renderTickets();
  renderActivities();

  ticketForm.reset();
});

updateDashboard();
renderTickets();
applyTheme(localStorage.getItem("theme") || "light");
renderActivities();

statusFilter.addEventListener("change", () => {
  currentPage = 1;
  renderTickets();
});

searchInput.addEventListener("input", () => {
  currentPage = 1;
  renderTickets();
});

sortFilter.addEventListener("change", () => {
  currentPage = 1;
  renderTickets();
});

closeModal.addEventListener("click", () => {
  ticketModal.style.display = "none";
});

ticketModal.addEventListener("click", (e) => {
  if (e.target === ticketModal) {
    ticketModal.style.display = "none";
  }
});

clearActivityBtn.addEventListener("click", () => {
  const confirmClear = confirm("Are you sure you want to clear all activity?");

  if (confirmClear) {
    activities = [];
    localStorage.removeItem("activities");
    renderActivities();
    showToast("Activity log cleared!");
  }
});

const convertToCSV = (data) => {
  return data
    .map((row) =>
      row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");
};

exportBtn.addEventListener("click", () => {
  if (tickets.length === 0) {
    alert("There are no tickets to export.");
    return;
  }

  const headers = [
    "ID",
    "Requester",
    "Title",
    "Description",
    "Priority",
    "Status",
    "Date Created",
  ];

  const rows = tickets.map((ticket) => [
    String(ticket.id),
    ticket.name,
    ticket.title,
    ticket.description,
    ticket.priority,
    ticket.status,
    ticket.createdAt || "Date unavailable",
  ]);

  const csvContent = convertToCSV([headers, ...rows]);

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "helpdesk-tickets.csv";
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

exportStatsBtn.addEventListener("click", () => {
  const stats = [
    ["Statistic", "Value"],
    ["Total Tickets", document.getElementById("total-tickets").textContent],
    ["Open Tickets", document.getElementById("open-tickets").textContent],
    [
      "In Progress Tickets",
      document.getElementById("progress-tickets").textContent,
    ],
    [
      "Resolved Tickets",
      document.getElementById("resolved-tickets").textContent,
    ],
    ["High Priority", highTickets.textContent],
    ["Medium Priority", mediumTickets.textContent],
    ["Low Priority", lowTickets.textContent],
    ["Overdue Tickets", overdueTickets.textContent],
  ];

  const csvContent = convertToCSV(stats);

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "dashboard-statistics.csv";
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
