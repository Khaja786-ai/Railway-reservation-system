// ✅ Online Railway Frontend App (Fixed + Optimized Version)
(function () {
  const BASE_URL =
    location.hostname === "localhost" || location.hostname === "127.0.0.1"
      ? "http://localhost:4000"
      : "";
  let USE_API = false;
  let API_READY = false;

  // ✅ Check if backend is available
  async function checkBackend() {
    if (!BASE_URL) {
      API_READY = true;
      return false;
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`${BASE_URL}/api/health`, {
        method: "GET",
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        USE_API = true;
        console.log("✅ Backend connected");
      } else {
        console.warn("⚠️ Backend not responding — using localStorage fallback");
      }
    } catch {
      console.warn("⚠️ Backend not available, using localStorage fallback");
    }
    API_READY = true;
    return USE_API;
  }

  // ✅ Keys for localStorage fallback
  const DB_KEYS = {
    users: "rail_users",
    sessions: "rail_session",
    trains: "rail_trains",
    bookings: "rail_bookings",
    payments: "rail_payments",
    feedback: "rail_feedback",
  };

  // ✅ Utility helpers
  function read(key, fallback = []) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch {
      return fallback;
    }
  }
  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
  function uid(prefix = "id") {
    return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
  }
  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }
  function formatCurrency(n) {
    return `₹${Number(n).toLocaleString("en-IN")}`;
  }

  // ✅ Seed demo data
  function seed() {
    if (!read(DB_KEYS.trains).length) {
      write(DB_KEYS.trains, [
        {
          id: "101",
          number: "101",
          name: "Express A",
          source: "Delhi",
          destination: "Mumbai",
          depart: "07:00",
          arrive: "15:00",
          fare: 850,
          seats: 40,
        },
        {
          id: "102",
          number: "102",
          name: "Rajdhani B",
          source: "Delhi",
          destination: "Kolkata",
          depart: "09:30",
          arrive: "19:00",
          fare: 1200,
          seats: 25,
        },
        {
          id: "201",
          number: "201",
          name: "Intercity C",
          source: "Chennai",
          destination: "Bengaluru",
          depart: "06:15",
          arrive: "10:45",
          fare: 550,
          seats: 60,
        },
      ]);
    }

    if (!read(DB_KEYS.users).length) {
      write(DB_KEYS.users, [
        {
          id: "admin",
          name: "Administrator",
          email: "admin@example.com",
          phone: "",
          username: "admin",
          password: "admin",
          role: "Admin",
          joinedOn: todayISO(),
        },
      ]);
    }
  }

  // ✅ Session helpers
  function setSession(user, token) {
    write(DB_KEYS.sessions, {
      userId: user.id,
      username: user.username,
      role: user.role,
      name: user.name,
      token: token || "",
    });
  }
  function getSession() {
    return read(DB_KEYS.sessions, null);
  }
  function clearSession() {
    localStorage.removeItem(DB_KEYS.sessions);
  }
  function requireRole(role) {
    const s = getSession();
    if (!s || (role && s.role !== role)) {
      window.location.href = "login.html";
    }
  }

  // ✅ Initialize Navigation
  function initNav() {
    const userEl = document.querySelector("[data-user]");
    const logoutBtn = document.querySelector("[data-logout]");
    const s = getSession();
    if (userEl) userEl.textContent = s ? `${s.name} (${s.role})` : "Guest";
    if (logoutBtn)
      logoutBtn.addEventListener("click", () => {
        clearSession();
        window.location.href = "index.html";
      });
  }

  // ✅ Register Page
  function initRegister() {
    const form = document.querySelector("#registerForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));

      const data = Object.fromEntries(new FormData(form).entries());
      if (data.password !== data.confirmPassword)
        return alert("Passwords do not match");

      if (USE_API) {
        try {
          const res = await fetch(`${BASE_URL}/api/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          });
          if (!res.ok) throw new Error("Registration failed");
          alert("Registration successful! Please login.");
          window.location.href = "login.html";
        } catch (err) {
          alert("Registration error: " + err.message);
        }
      } else {
        const users = read(DB_KEYS.users);
        if (users.some((u) => u.username === data.username))
          return alert("User already exists!");
        const user = {
          id: uid("u"),
          name: data.fullname,
          email: data.email,
          phone: data.mobile,
          username: data.username,
          password: data.password,
          role: "User",
          joinedOn: todayISO(),
        };
        users.push(user);
        write(DB_KEYS.users, users);
        alert("Registration successful (Local mode). Please login.");
        window.location.href = "login.html";
      }
    });
  }

  // ✅ Login Page
  function initLogin() {
    const form = document.querySelector("#loginForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));

      const data = Object.fromEntries(new FormData(form).entries());
      if (USE_API) {
        try {
          const res = await fetch(`${BASE_URL}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          });
          const response = await res.json();
          if (!res.ok) throw new Error(response.error || "Invalid credentials");
          setSession(response.profile, response.token);
          window.location.href =
            response.profile.role === "Admin"
              ? "admin_dashboard.html"
              : "user_dashboard.html";
        } catch (err) {
          alert(err.message);
        }
      } else {
        const users = read(DB_KEYS.users);
        const user = users.find(
          (u) =>
            (u.username === data.username || u.email === data.username) &&
            u.password === data.password
        );
        if (!user) return alert("Invalid credentials!");
        setSession(user);
        window.location.href =
          user.role === "Admin"
            ? "admin_dashboard.html"
            : "user_dashboard.html";
      }
    });
  }

  // ✅ Search Trains Page
  function initSearch() {
    const form = document.querySelector("#searchForm");
    const tbody = document.querySelector("#searchResults");
    if (!form || !tbody) return;

    // Function to display trains
    async function displayTrains(from = '', to = '', date = '') {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));

      let list = [];

      if (USE_API && BASE_URL) {
        try {
          const url = `${BASE_URL}/api/search?from=${encodeURIComponent(from || '')}&to=${encodeURIComponent(to || '')}`;
          console.log('🔍 Fetching trains from:', url);
          const res = await fetch(url);
          console.log('📡 Response status:', res.status, res.statusText);
          if (!res.ok) {
            const errorText = await res.text();
            console.error('❌ Search failed:', errorText);
            throw new Error('Search failed: ' + errorText);
          }
          list = await res.json();
          console.log(`✅ Found ${list.length} trains from database:`, list);
          if (list.length > 0) {
            console.log('First train:', list[0]);
          }
        } catch (err) {
          console.error("❌ Search error:", err);
          alert("Error searching trains: " + err.message);
          return;
        }
      } else {
        const trains = read(DB_KEYS.trains);
        list = trains.filter(t => 
          (!from || t.source.toLowerCase().includes(from.toLowerCase())) && 
          (!to || t.destination.toLowerCase().includes(to.toLowerCase()))
        );
      }

      tbody.innerHTML = '';
      if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="center">No trains found. Try different search criteria or make sure trains are added to database.</td></tr>';
        return;
      }

      list.forEach(t => {
        const tr = document.createElement('tr');
        // Handle different field names (number vs trainNumber, etc.)
        const trainNum = t.number || t.trainNumber || t.train_no || 'N/A';
        const trainName = t.name || t.trainName || t.train_name || 'N/A';
        const trainSource = t.source || t.fromStation || t.from || 'N/A';
        const trainDest = t.destination || t.toStation || t.to || 'N/A';
        const trainDepart = t.depart || t.departure || t.depart_time || 'N/A';
        const trainArrive = t.arrive || t.arrival || t.arrive_time || 'N/A';
        const trainFare = t.fare || 0;
        const trainSeats = t.seats || 0;
        const trainId = t.id || t.trainId || t.train_id || '';
        
        tr.innerHTML = `
          <td>${trainNum}</td>
          <td>${trainName}</td>
          <td>${trainSource}</td>
          <td>${trainDest}</td>
          <td>${trainDepart}–${trainArrive}</td>
          <td>${formatCurrency(trainFare)}</td>
          <td>${trainSeats}</td>
          <td><button data-book data-train='${trainId}' data-date='${date || todayISO()}'>Book Now</button></td>
        `;
        tbody.appendChild(tr);
      });

      // Add click handlers for Book Now buttons
      tbody.querySelectorAll('[data-book]').forEach(btn => {
        btn.addEventListener('click', () => {
          const trainId = btn.getAttribute('data-train');
          const travelDate = btn.getAttribute('data-date') || todayISO();
          if (!trainId) {
            alert('Error: Train ID not found');
            return;
          }
          console.log('Booking train ID:', trainId, 'Date:', travelDate);
          sessionStorage.setItem('selected_train', JSON.stringify({ trainId, travelDate }));
          window.location.href = 'booking.html';
        });
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const { from, to, date } = Object.fromEntries(new FormData(form).entries());
      await displayTrains(from, to, date);
    });

    // Auto-search if URL has parameters, otherwise show all trains
    (async () => {
      const params = new URLSearchParams(location.search);
      if (params.size) {
        document.getElementById('from').value = params.get('from') || '';
        document.getElementById('to').value = params.get('to') || '';
        document.getElementById('date').value = params.get('date') || '';
        const from = params.get('from') || '';
        const to = params.get('to') || '';
        const date = params.get('date') || '';
        await displayTrains(from, to, date);
      } else {
        // Show all trains on page load
        await displayTrains('', '', '');
      }
    })();
  }

  // ✅ Booking Page
  function initBooking() {
    const info = document.querySelector('#selectedTrain');
    const form = document.querySelector('#bookingForm');
    if (!info || !form) return;

    async function loadTrain() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      const sel = JSON.parse(sessionStorage.getItem('selected_train') || 'null');
      if (!sel) { window.location.href = 'search.html'; return; }

      let train = null;
      if (USE_API && BASE_URL) {
        try {
          const trains = await fetch(`${BASE_URL}/api/trains`).then(r => r.json());
          console.log('Available trains:', trains);
          console.log('Looking for train ID:', sel.trainId);
          train = trains.find(t => t.id === sel.trainId || t.number === sel.trainId);
          if (!train) {
            // Try by train number
            train = trains.find(t => String(t.number) === String(sel.trainId));
          }
        } catch (err) {
          console.error('Error loading train:', err);
          alert('Error loading train details');
          window.location.href = 'search.html';
          return;
        }
      } else {
        train = read(DB_KEYS.trains).find(t => t.id === sel.trainId || t.number === sel.trainId);
      }

      if (!train) {
        console.error('Train not found with ID:', sel.trainId);
        alert('Train not found. Please search again.');
        window.location.href = 'search.html';
        return;
      }
      
      console.log('Selected train:', train);
      info.textContent = `${train.name || train.trainName} (${train.number || train.trainNumber}) | ${train.source || train.fromStation} → ${train.destination || train.toStation} | Fare ${formatCurrency(train.fare)}`;
      
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const s = getSession();
        if (!s || s.role !== 'User') { alert('Please login as User to book.'); window.location.href = 'login.html'; return; }
        
        const data = Object.fromEntries(new FormData(form).entries());
        const travelDate = sel.travelDate || todayISO();
        const draft = {
          id: uid('bk'),
          pnr: Math.floor(90000 + Math.random() * 99999).toString(),
          userId: s.userId,
          username: s.username,
          trainId: train.id,
          trainName: train.name || train.trainName,
          trainNumber: train.number || train.trainNumber,
          from: train.source || train.fromStation,
          to: train.destination || train.toStation,
          date: travelDate,
          passenger: { name: data.passengerName, age: data.age, gender: data.gender, class: data.class, count: Number(data.count || 1) },
          fare: train.fare,
          status: 'Pending Payment'
        };

        if (USE_API && BASE_URL) {
          try {
            console.log('Creating booking:', { trainId: train.id, userId: s.userId });
            const res = await fetch(`${BASE_URL}/api/bookings`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s.token}` },
              body: JSON.stringify({
                trainId: train.id, trainName: draft.trainName, trainNumber: draft.trainNumber,
                from: draft.from, to: draft.to, date: draft.date, passenger: draft.passenger, fare: draft.fare
              })
            });
            
            const j = await res.json();
            console.log('Booking response:', j);
            
            if (!res.ok) {
              const errorMsg = j.error || 'Booking failed';
              console.error('Booking error:', errorMsg);
              throw new Error(errorMsg);
            }
            
            // Use the booking ID from server
            draft.id = j.id;
            draft.pnr = j.pnr;
            console.log('Booking created successfully:', { id: draft.id, pnr: draft.pnr });
          } catch (err) {
            console.error('Booking failed:', err);
            alert('Booking failed: ' + err.message);
            return;
          }
        }
        
        console.log('Saving draft booking to session:', draft);
        sessionStorage.setItem('draft_booking', JSON.stringify(draft));
        window.location.href = 'payment.html';
      });
    }
    loadTrain();
  }

  // ✅ Payment Page
  function initPayment() {
    const info = document.querySelector('#paymentInfo');
    const form = document.querySelector('#paymentForm');
    if (!info || !form) return;

    async function loadBooking() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      const draftStr = sessionStorage.getItem('draft_booking');
      console.log('Loading booking from session:', draftStr);
      
      if (!draftStr) {
        alert('No booking found. Please start a new booking.');
        window.location.href = 'search.html';
        return;
      }
      
      const draft = JSON.parse(draftStr);
      console.log('Draft booking:', draft);
      
      if (!draft || !draft.id) {
        alert('Invalid booking data. Please try booking again.');
        window.location.href = 'search.html';
        return;
      }
      
      info.textContent = `${draft.trainName} • ${draft.from} → ${draft.to} • Passenger: ${draft.passenger.name} • Amount: ${formatCurrency(draft.fare * draft.passenger.count)}`;
      
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const method = new FormData(form).get('method');
        const s = getSession();
        
        if (!s || !s.token) {
          alert('Please login to complete payment');
          window.location.href = 'login.html';
          return;
        }
        
        if (USE_API && BASE_URL) {
          try {
            console.log('Processing payment for booking:', draft.id);
            const res = await fetch(`${BASE_URL}/api/payments`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s.token}` },
              body: JSON.stringify({ bookingId: draft.id, amount: draft.fare * draft.passenger.count, method })
            });
            
            const response = await res.json();
            console.log('Payment response:', response);
            
            if (!res.ok) {
              const errorMsg = response.error || 'Payment failed';
              console.error('Payment error:', errorMsg);
              alert('Payment failed: ' + errorMsg);
              return;
            }
            
            console.log('Payment successful!');
          } catch (err) {
            console.error('Payment network error:', err);
            alert('Payment failed: ' + err.message);
            return;
          }
        } else {
          const payments = read(DB_KEYS.payments);
          const bookings = read(DB_KEYS.bookings);
          const pay = { id: uid('pay'), bookingId: draft.id, pnr: draft.pnr, amount: draft.fare * draft.passenger.count, method, createdAt: new Date().toISOString() };
          payments.push(pay); draft.status = 'Confirmed'; bookings.push(draft);
          write(DB_KEYS.payments, payments); write(DB_KEYS.bookings, bookings);
        }
        
        // Save PNR for ticket confirmation page
        sessionStorage.setItem('confirmed_pnr', draft.pnr);
        sessionStorage.setItem('confirmed_booking', JSON.stringify(draft));
        sessionStorage.removeItem('draft_booking');
        sessionStorage.removeItem('selected_train');
        
        // Redirect to ticket confirmation page
        window.location.href = 'ticket_confirmation.html?pnr=' + draft.pnr;
      });
    }
    loadBooking();
  }

  // ✅ My Bookings Page
  function initMyBookings() {
    requireRole('User');
    const tbody = document.querySelector('#myBookings');
    if (!tbody) return;

    async function loadBookings() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      const s = getSession();
      let bookings = [];
      
      if (USE_API && BASE_URL) {
        try {
          const res = await fetch(`${BASE_URL}/api/bookings/my`, { headers: { 'Authorization': `Bearer ${s.token}` } });
          if (!res.ok) throw new Error('Failed to load bookings');
          bookings = await res.json();
          console.log('Bookings loaded:', bookings);
          
          // Parse passengerJson safely
          bookings = bookings.map(b => {
            let passenger = {};
            try {
              // Check if passengerJson exists and is a string
              if (b.passengerJson && typeof b.passengerJson === 'string') {
                passenger = JSON.parse(b.passengerJson);
              } else if (b.passenger && typeof b.passenger === 'object') {
                // Already an object
                passenger = b.passenger;
              } else if (b.passengerJson && typeof b.passengerJson === 'object') {
                // Already parsed
                passenger = b.passengerJson;
              }
            } catch (e) {
              console.warn('Error parsing passenger data:', e, b);
              passenger = {};
            }
            
            return { 
              ...b, 
              passenger, 
              from: b.fromStation || b.from, 
              to: b.toStation || b.to 
            };
          });
        } catch (err) {
          console.error('Error loading bookings:', err);
          alert('Error loading bookings: ' + err.message);
          return;
        }
      } else {
        bookings = read(DB_KEYS.bookings).filter(b => b.userId === s.userId).sort((a, b) => b.date.localeCompare(a.date));
      }
      
      tbody.innerHTML = '';
      if (bookings.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="center">No bookings found</td></tr>';
        return;
      }
      
      bookings.forEach(b => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${b.pnr}</td>
          <td>${b.trainName}</td>
          <td>${b.date}</td>
          <td>${b.from}</td>
          <td>${b.to}</td>
          <td><span class="pill ${b.status === 'Cancelled' ? 'red' : b.status === 'Confirmed' ? 'green' : 'gray'}">${b.status}</span></td>
          <td>${b.status === 'Cancelled' ? '' : '<button class="danger" data-cancel="' + b.id + '">Cancel</button>'}</td>
        `;
        tbody.appendChild(tr);
      });
      
      tbody.querySelectorAll('[data-cancel]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-cancel');
          const reason = prompt('Please enter reason for cancellation (optional):') || 'User cancellation';
          if (reason === null) return; // User cancelled the prompt
          
          if (USE_API && BASE_URL) {
            const s = getSession();
            try {
              const res = await fetch(`${BASE_URL}/api/bookings/${id}/cancel`, { 
                method: 'POST', 
                headers: { 
                  'Authorization': `Bearer ${s.token}`,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ reason })
              });
              if (res.ok) {
                const data = await res.json();
                alert(`Booking cancelled. Refund amount: ${formatCurrency(data.refundAmount || 0)}`);
              } else {
                alert('Error cancelling booking');
              }
            } catch (err) {
              console.error('Cancellation error:', err);
              alert('Error cancelling booking');
            }
          } else {
            const list = read(DB_KEYS.bookings);
            const idx = list.findIndex(x => x.id === id);
            if (idx >= 0) { list[idx].status = 'Cancelled'; write(DB_KEYS.bookings, list); }
          }
          loadBookings();
        });
      });
    }
    loadBookings();
  }

  // ✅ Contact Page
  function initContact() {
    const form = document.querySelector('#contactForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      
      const data = Object.fromEntries(new FormData(form).entries());
      if (USE_API && BASE_URL) {
        try {
          const res = await fetch(`${BASE_URL}/api/feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
          });
          if (!res.ok) throw new Error('Failed to send feedback');
          form.reset();
          alert('Thanks for your feedback!');
        } catch (err) {
          alert('Error: ' + err.message);
        }
      } else {
        const feedback = read(DB_KEYS.feedback);
        feedback.push({ id: uid('fb'), ...data, createdAt: new Date().toISOString() });
        write(DB_KEYS.feedback, feedback);
        form.reset();
        alert('Thanks for your feedback!');
      }
    });
  }

  // ✅ Admin Dashboard
  async function initAdminDashboard() {
    requireRole('Admin');
    // Also initialize assistant if present
    initAssistant();
    while (!API_READY) await new Promise((r) => setTimeout(r, 100));
    
    if (USE_API && BASE_URL) {
      const s = getSession();
      try {
        const res = await fetch(`${BASE_URL}/api/admin/summary`, { headers: { 'Authorization': `Bearer ${s.token}` } });
        const j = await res.json();
        document.querySelector('[data-total-trains]').textContent = String(j.totalTrains);
        document.querySelector('[data-total-users]').textContent = String(j.totalUsers);
        document.querySelector('[data-total-bookings]').textContent = String(j.totalBookings);
        document.querySelector('[data-total-cancellations]').textContent = String(j.cancellations);
      } catch (err) {
        console.error('Error loading admin summary:', err);
      }
    } else {
      document.querySelector('[data-total-trains]').textContent = String(read(DB_KEYS.trains).length);
      document.querySelector('[data-total-users]').textContent = String(read(DB_KEYS.users).filter(u => u.role === 'User').length);
      const bookings = read(DB_KEYS.bookings);
      document.querySelector('[data-total-bookings]').textContent = String(bookings.length);
      document.querySelector('[data-total-cancellations]').textContent = String(bookings.filter(b => b.status === 'Cancelled').length);
    }
  }

  // ✅ Manage Trains
  async function initManageTrains() {
    requireRole('Admin');
    const form = document.querySelector('#trainForm');
    const tbody = document.querySelector('#trainsTable');
    const idField = document.querySelector('#t_id');
    if (!form || !tbody) return;

    async function render() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      let trains = [];
      if (USE_API && BASE_URL) {
        const res = await fetch(`${BASE_URL}/api/trains`);
        trains = await res.json();
      } else {
        trains = read(DB_KEYS.trains);
      }
      tbody.innerHTML = '';
      trains.forEach(t => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${t.number}</td>
          <td>${t.name}</td>
          <td>${t.source}</td>
          <td>${t.destination}</td>
          <td>${t.arrive}</td>
          <td>${t.depart}</td>
          <td>${formatCurrency(t.fare)}</td>
          <td class="actions"><button data-edit='${t.id}'>Edit</button><button class="danger" data-del='${t.id}'>Delete</button></td>
        `;
        tbody.appendChild(tr);
      });
      tbody.querySelectorAll('[data-edit]').forEach(b => {
        b.addEventListener('click', async () => {
          const id = b.getAttribute('data-edit');
          let t;
          if (USE_API && BASE_URL) {
            const trains = await fetch(`${BASE_URL}/api/trains`).then(r => r.json());
            t = trains.find(x => x.id === id);
          } else {
            t = read(DB_KEYS.trains).find(x => x.id === id);
          }
          if (!t) return;
          idField.value = t.id;
          form.number.value = t.number;
          form.name.value = t.name;
          form.source.value = t.source;
          form.destination.value = t.destination;
          form.arrive.value = t.arrive;
          form.depart.value = t.depart;
          form.fare.value = t.fare;
          form.seats.value = t.seats;
        });
      });
      tbody.querySelectorAll('[data-del]').forEach(b => {
        b.addEventListener('click', async () => {
          const id = b.getAttribute('data-del');
          if (USE_API && BASE_URL) {
            const s = getSession();
            await fetch(`${BASE_URL}/api/trains/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${s.token}` } });
          } else {
            const trains = read(DB_KEYS.trains);
            write(DB_KEYS.trains, trains.filter(t => t.id !== id));
          }
          render();
        });
      });
    }
    form.addEventListener('reset', () => { idField.value = ''; });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      if (USE_API && BASE_URL) {
        const s = getSession();
        if (idField.value) {
          await fetch(`${BASE_URL}/api/trains/${idField.value}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s.token}` },
            body: JSON.stringify({ ...data, fare: Number(data.fare), seats: Number(data.seats) })
          });
        } else {
          await fetch(`${BASE_URL}/api/trains`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s.token}` },
            body: JSON.stringify({ ...data, fare: Number(data.fare), seats: Number(data.seats) })
          });
        }
      } else {
        const trains = read(DB_KEYS.trains);
        if (idField.value) {
          const idx = trains.findIndex(t => t.id === idField.value);
          if (idx >= 0) trains[idx] = { id: idField.value, ...data, fare: Number(data.fare), seats: Number(data.seats) };
        } else {
          trains.push({ id: uid('t'), ...data, fare: Number(data.fare), seats: Number(data.seats) });
        }
        write(DB_KEYS.trains, trains);
      }
      form.reset(); idField.value = '';
      render();
    });
    render();
  }

  // ✅ Manage Users
  async function initManageUsers() {
    requireRole('Admin');
    const tbody = document.querySelector('#usersTable');
    if (!tbody) return;

    async function loadUsers() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      let users = [];
      if (USE_API && BASE_URL) {
        const s = getSession();
        const res = await fetch(`${BASE_URL}/api/admin/users`, { headers: { 'Authorization': `Bearer ${s.token}` } });
        users = await res.json();
      } else {
        users = read(DB_KEYS.users).filter(u => u.role !== 'Admin');
      }
      tbody.innerHTML = '';
      users.forEach(u => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${u.id}</td>
          <td>${u.name}</td>
          <td>${u.email}</td>
          <td>${u.phone || '-'}</td>
          <td>${u.joinedOn}</td>
          <td><button class="danger" data-del='${u.id}'>Delete</button></td>
        `;
        tbody.appendChild(tr);
      });
      tbody.querySelectorAll('[data-del]').forEach(b => {
        b.addEventListener('click', async () => {
          const id = b.getAttribute('data-del');
          if (USE_API && BASE_URL) {
            const s = getSession();
            await fetch(`${BASE_URL}/api/admin/users/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${s.token}` } });
          } else {
            const users = read(DB_KEYS.users);
            write(DB_KEYS.users, users.filter(u => u.id !== id));
          }
          loadUsers();
        });
      });
    }
    loadUsers();
  }

  // ✅ Manage Bookings
  async function initManageBookings() {
    requireRole('Admin');
    const tbody = document.querySelector('#bookingsTable');
    if (!tbody) return;

    async function loadBookings() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      let list = [];
      if (USE_API && BASE_URL) {
        const s = getSession();
        const res = await fetch(`${BASE_URL}/api/admin/bookings`, { headers: { 'Authorization': `Bearer ${s.token}` } });
        list = await res.json();
        list = list.map(b => ({ ...b, from: b.fromStation, to: b.toStation }));
      } else {
        list = read(DB_KEYS.bookings);
      }
      tbody.innerHTML = '';
      list.forEach(b => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${b.pnr}</td>
          <td>${b.trainName}</td>
          <td>${b.username}</td>
          <td>${b.from}</td>
          <td>${b.to}</td>
          <td>${b.date}</td>
          <td>${b.status}</td>
        `;
        tbody.appendChild(tr);
      });
    }
    loadBookings();
  }

  // ✅ Reports
  async function initReports() {
    requireRole('Admin');
    const elBookings = document.querySelector('[data-bookings-per-day]');
    const elRevenue = document.querySelector('[data-revenue]');
    if (!elBookings || !elRevenue) return;

    while (!API_READY) await new Promise((r) => setTimeout(r, 100));
    if (USE_API && BASE_URL) {
      const s = getSession();
      const res = await fetch(`${BASE_URL}/api/admin/reports`, { headers: { 'Authorization': `Bearer ${s.token}` } });
      const j = await res.json();
      const txt = (j.perDay || []).map(x => `${x.day}: ${x.count}`).join(' | ') || 'No data';
      elBookings.textContent = txt;
      elRevenue.textContent = formatCurrency(j.revenue || 0);
    } else {
      const bookings = read(DB_KEYS.bookings);
      const payments = read(DB_KEYS.payments);
      const perDay = bookings.reduce((acc, b) => { acc[b.date] = (acc[b.date] || 0) + 1; return acc; }, {});
      const revenue = payments.reduce((s, p) => s + (p.amount || 0), 0);
      elBookings.textContent = Object.entries(perDay).map(([d, c]) => `${d}: ${c}`).join(' | ') || 'No data';
      elRevenue.textContent = formatCurrency(revenue);
    }
  }

  // ✅ AI Travel Assistant
  function initAssistant() {
    const form = document.querySelector('#chatForm') || document.querySelector('#assistantForm');
    const output = document.querySelector('#chatList') || document.querySelector('#assistantOut');
    if (!form || !output) {
      console.log('Assistant elements not found:', { form: !!form, output: !!output });
      return;
    }
    console.log('Initializing AI Assistant...');

    async function processQuery(query) {
      console.log('Processing query:', query);
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      
      if (!query || !query.trim()) {
        return 'Please enter a question. Try: "from Delhi to Mumbai" or "train 101"';
      }
      // Intent detection: booking instructions, cancellation, PNR/confirmation checks
      const lower = query.toLowerCase();

      // Helper to lookup booking by PNR (API or localStorage)
      async function findBookingByPNR(pnr) {
        if (!pnr) return null;
        if (USE_API && BASE_URL) {
          try {
            const s = getSession();
            const res = await fetch(`${BASE_URL}/api/bookings/my`, { headers: s && s.token ? { 'Authorization': `Bearer ${s.token}` } : {} });
            if (res.ok) {
              const list = await res.json();
              return list.find(b => String(b.pnr) === String(pnr));
            }
          } catch (e) {
            console.error('Error fetching bookings for PNR lookup:', e);
          }
        }
        const bookings = read(DB_KEYS.bookings);
        return bookings.find(b => String(b.pnr) === String(pnr));
      }

      // If user asks how to book
      if (/how\s+to\s+book|how\s+do\s+i\s+book|book\s+a?\s*ticket/i.test(query)) {
        return `How to book a ticket (quick steps):\n\n1) Go to Search Train (link: search.html)\n2) Enter 'From' and 'To' stations and select date\n3) Choose a train from the results and click 'Book Now'\n4) Fill passenger details and continue to payment\n5) After payment you'll get a PNR and ticket confirmation (viewable at My Bookings or Ticket Confirmation page).`;
      }

      // If user asks how to cancel
      if (/how\s+to\s+cancel|cancel\s+ticket|i\s+want\s+to\s+cancel/i.test(query)) {
        // If PNR provided, offer status and link to cancel steps
        const pnrMatch = query.match(/pnr\s*[:#]?\s*(\d{3,10})/i) || query.match(/(\d{3,10})/);
        if (pnrMatch) {
          const pnr = pnrMatch[1];
          const booking = await findBookingByPNR(pnr);
          if (booking) {
              // Return a prompt object so UI can render confirmation button
              return { type: 'cancel_prompt', booking };
          } else {
            return `I couldn't find a booking for PNR ${pnr}. If you booked on this device try 'My Bookings' page or provide the correct PNR. To cancel generally: go to My Bookings → Select booking → Cancel.`;
          }
        }
        return `To cancel a ticket: \n1) Login to your account (login.html)\n2) Open My Bookings (mybookings.html)\n3) Find the booking and click 'Cancel'.\nIf you have a PNR, you can ask me 'PNR 12345' and I'll try to find its status for you.`;
      }

      // If user asks about confirmation or 'is my ticket confirmed'
      if (/is\s+my\s+ticket\s+confirmed|is\s+my\s+booking\s+confirmed|confirmation/i.test(lower)) {
        const pnrMatch = query.match(/pnr\s*[:#]?\s*(\d{3,10})/i) || query.match(/(\d{3,10})/);
        if (pnrMatch) {
          const pnr = pnrMatch[1];
          const booking = await findBookingByPNR(pnr);
          if (booking) {
            return `PNR ${booking.pnr} — Status: ${booking.status || 'Unknown'}.\nTrain: ${booking.trainName || booking.trainNumber || 'N/A'}\nRoute: ${booking.from || booking.fromStation || 'N/A'} → ${booking.to || booking.toStation || 'N/A'}\nDate: ${booking.date || 'N/A'}\nView ticket: ticket_confirmation.html?pnr=${booking.pnr}`;
          }
          return `I couldn't find a booking with PNR ${pnr}. Make sure the PNR is correct or check My Bookings (mybookings.html).`;
        }
        // If no PNR, check session latest booking
        const sessionBookingStr = sessionStorage.getItem('confirmed_booking') || sessionStorage.getItem('draft_booking');
        if (sessionBookingStr) {
          try {
            const b = JSON.parse(sessionBookingStr);
            return `Latest booking on this device — PNR: ${b.pnr || 'N/A'} — Status: ${b.status || 'N/A'} — View: ticket_confirmation.html?pnr=${b.pnr || ''}`;
          } catch (e) {
            // fall through
          }
        }
        return `To check confirmation, provide a PNR (e.g., 'PNR 12345') or open My Bookings (mybookings.html).`;
      }

      // Simple text parsing for train search
      let from = '', to = '', date = '';

      // Natural date parsing helper (today, tomorrow, in N days, next Monday, etc.)
      function parseNaturalDate(q) {
        q = (q || '').toLowerCase();
        const today = new Date();
        // today
        if (/\btoday\b/.test(q)) return today.toISOString().slice(0,10);
        // tomorrow
        if (/\btomorrow\b/.test(q)) { const d = new Date(today); d.setDate(d.getDate()+1); return d.toISOString().slice(0,10); }
        // in N days
        const inDays = q.match(/in\s+(\d{1,2})\s+days?/);
        if (inDays) { const d = new Date(today); d.setDate(d.getDate()+Number(inDays[1])); return d.toISOString().slice(0,10); }
        // next <weekday>
        const wk = q.match(/next\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/);
        const thisWk = q.match(/this\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/);
        const dayNames = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
        if (wk || thisWk) {
          const which = (wk && wk[1]) || (thisWk && thisWk[1]);
          const target = dayNames.indexOf(which);
          if (target >= 0) {
            const d = new Date(today);
            const diff = (target - d.getDay() + 7) % 7;
            // 'next' should mean next week, not today
            const add = (wk ? (diff === 0 ? 7 : (diff)) : (diff));
            d.setDate(d.getDate() + add);
            return d.toISOString().slice(0,10);
          }
        }
        // fallback: ISO yyyy-mm-dd
        const iso = q.match(/(\d{4}-\d{2}-\d{2})/);
        if (iso) return iso[1];
        return null;
      }

      const parsedDate = parseNaturalDate(query);
      if (parsedDate) date = parsedDate;

      // Try to extract "from X to Y" pattern (improved regex)
      const fromMatch = query.match(/from\s+([a-zA-Z\s]+?)(?:\s+to|\s*$)/i) || query.match(/from\s+(\w+)/i);
      const toMatch = query.match(/to\s+([a-zA-Z\s]+?)(?:\s|$)/i) || query.match(/to\s+(\w+)/i);
      if (fromMatch) from = fromMatch[1].trim();
      if (toMatch) to = toMatch[1].trim();

      // Try to extract ISO date if present
      const dateMatch = query.match(/(\d{4}-\d{2}-\d{2})/);
      if (dateMatch) date = dateMatch[1];

      // Try to extract train number
      const trainNumMatch = query.match(/train\s+(\d+)/i) || query.match(/(?:^|\s)(\d{3,5})(?:\s|$)/);

      console.log('Parsed query:', { from, to, date, trainNum: trainNumMatch ? (trainNumMatch[1] || trainNumMatch[2]) : null });
      
  let trains = [];
      if (USE_API && BASE_URL) {
        try {
          const url = `${BASE_URL}/api/search?from=${encodeURIComponent(from || '')}&to=${encodeURIComponent(to || '')}`;
          console.log('Fetching from:', url);
          const res = await fetch(url);
          if (res.ok) {
            trains = await res.json();
            console.log('Trains found:', trains.length);
            if (trainNumMatch) {
              const num = trainNumMatch[1] || trainNumMatch[2];
              trains = trains.filter(t => {
                const trainNum = String(t.number || t.trainNumber || '');
                return trainNum.includes(String(num));
              });
              console.log('Filtered by train number:', trains.length);
            }
          } else {
            console.error('Search failed:', res.status);
          }
        } catch (err) {
          console.error('Assistant search error:', err);
          return 'Error searching trains. Please try again.';
        }
      } else {
        const allTrains = read(DB_KEYS.trains);
        trains = allTrains.filter(t => {
          if (from && !t.source.toLowerCase().includes(from.toLowerCase())) return false;
          if (to && !t.destination.toLowerCase().includes(to.toLowerCase())) return false;
          if (trainNumMatch) {
            const num = trainNumMatch[1] || trainNumMatch[2];
            if (!(t.number || '').includes(num)) return false;
          }
          return true;
        });
      }
      
      if (trains.length === 0) {
        return 'No trains found. Try:\n• "from Delhi to Mumbai"\n• "train 101"\n• "from Chennai to Bangalore"';
      }

      // Normalize train objects for UI rendering
      const normalized = trains.map(t => ({
        id: t.id || t.trainId || (t.number || t.trainNumber) || '',
        number: t.number || t.trainNumber || 'N/A',
        name: t.name || t.trainName || 'N/A',
        source: t.source || t.fromStation || t.from || 'N/A',
        destination: t.destination || t.toStation || t.to || 'N/A',
        depart: t.depart || t.departure || t.depart_time || '',
        arrive: t.arrive || t.arrival || t.arrive_time || '',
        fare: t.fare || 0,
        seats: t.seats || 0
      }));

      // Return structured result so the UI can render interactive elements
      return { type: 'trains', count: trains.length, trains: normalized, travelDate: date || null };
    }

    if (output.id === 'chatList') {
      // Chat interface for ai_assistant.html (rich interactive messages)
      function addUserMessage(text) {
        const div = document.createElement('div');
        div.className = 'mb-8';
        div.innerText = 'You: ' + text;
        output.appendChild(div);
        output.scrollTop = output.scrollHeight;
      }

      function addAssistantText(text) {
        const div = document.createElement('div');
        div.className = 'mb-8 helper';
        // preserve line breaks
        div.innerHTML = '<strong>Assistant:</strong><br/>' + text.replace(/\n/g, '<br/>');
        output.appendChild(div);
        output.scrollTop = output.scrollHeight;
      }

      function renderTrainsResult(response) {
        const container = document.createElement('div');
        container.className = 'mb-8 helper';
        const header = document.createElement('div');
        header.innerHTML = `<strong>Assistant:</strong><br/>Found ${response.count} train(s):`;
        container.appendChild(header);
        const list = document.createElement('div');
        list.style.marginTop = '8px';
        response.trains.slice(0, 10).forEach(t => {
          const card = document.createElement('div');
          card.style.border = '1px solid #e5e7eb';
          card.style.padding = '8px';
          card.style.marginBottom = '8px';
          card.innerHTML = `
            <div><strong>${t.number} - ${t.name}</strong></div>
            <div>${t.source} → ${t.destination}</div>
            <div>Fare: ${formatCurrency(t.fare)} | Seats: ${t.seats}</div>
            <div style="margin-top:8px;"><button class="button" data-book-train data-train='${encodeURIComponent(t.id)}' data-trainnum='${encodeURIComponent(t.number)}'>Book Now</button></div>
          `;
          list.appendChild(card);
        });
        container.appendChild(list);
        output.appendChild(container);
        output.scrollTop = output.scrollHeight;

        // Attach handlers for Book Now buttons
        container.querySelectorAll('[data-book-train]').forEach(btn => {
          btn.addEventListener('click', () => {
            const trainId = decodeURIComponent(btn.getAttribute('data-train'));
            const trainNum = decodeURIComponent(btn.getAttribute('data-trainnum'));
            const travelDate = response.travelDate || todayISO();
            // Save selection and navigate to booking page
            sessionStorage.setItem('selected_train', JSON.stringify({ trainId: trainId, travelDate }));
            window.location.href = 'booking.html';
          });
        });
      }

      async function performCancelAction(booking) {
        // booking may contain id or pnr
        const s = getSession();
        if (!s || !s.token) {
          alert('Please login to cancel a booking. You will be redirected to login page.');
          window.location.href = 'login.html';
          return;
        }

        // Confirm again with native confirm dialog
        const ok = confirm(`Confirm cancellation for PNR ${booking.pnr || ''}? This action cannot be undone.`);
        if (!ok) return;

        // Perform cancellation via API or local storage
        if (USE_API && BASE_URL) {
          try {
            const id = booking.id || booking.bookingId || booking.pnr;
            const url = `${BASE_URL}/api/bookings/${id}/cancel`;
            const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s.token}` }, body: JSON.stringify({ reason: 'Cancelled via assistant' }) });
            if (res.ok) {
              const j = await res.json();
              addAssistantText(`Cancellation successful. Refund amount: ${formatCurrency(j.refundAmount || 0)}.`);
              return;
            } else {
              const txt = await res.text();
              addAssistantText('Cancellation failed: ' + txt);
              return;
            }
          } catch (err) {
            console.error('Cancellation API error:', err);
            addAssistantText('Cancellation failed: ' + (err.message || 'Network error'));
            return;
          }
        }

        // Local mode: update bookings in localStorage
        const list = read(DB_KEYS.bookings);
        const idx = list.findIndex(b => String(b.pnr) === String(booking.pnr) || String(b.id) === String(booking.id));
        if (idx >= 0) {
          list[idx].status = 'Cancelled';
          write(DB_KEYS.bookings, list);
          addAssistantText(`Cancellation successful for PNR ${list[idx].pnr}.`);
        } else {
          addAssistantText('Cancellation failed: booking not found in local data.');
        }
      }

      function renderCancelPrompt(booking) {
        const container = document.createElement('div');
        container.className = 'mb-8 helper';
        container.innerHTML = `<strong>Assistant:</strong><br/>Booking found:<br/>
          PNR: ${booking.pnr || ''}<br/>
          Train: ${booking.trainName || booking.trainNumber || ''}<br/>
          Route: ${(booking.from || booking.fromStation || '')} → ${(booking.to || booking.toStation || '')}<br/>
          Date: ${booking.date || ''}<br/>
          Status: ${booking.status || ''}<br/>
          <div style="margin-top:8px"><button class="danger" data-confirm-cancel data-pnr='${booking.pnr || ''}'>Confirm Cancel</button></div>`;
        output.appendChild(container);
        output.scrollTop = output.scrollHeight;

        const btn = container.querySelector('[data-confirm-cancel]');
        if (btn) {
          btn.addEventListener('click', async () => {
            btn.disabled = true;
            btn.textContent = 'Cancelling...';
            await performCancelAction(booking);
            btn.remove();
          });
        }
      }

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const query = new FormData(form).get('q');
        if (!query) return;
        addUserMessage(query);
        form.querySelector('input').value = '';
        const response = await processQuery(query);

        // Handle structured responses
        if (!response) return;
        if (typeof response === 'string') {
          addAssistantText(response);
        } else if (response.type === 'trains') {
          renderTrainsResult(response);
        } else if (response.type === 'cancel_prompt' && response.booking) {
          renderCancelPrompt(response.booking);
        } else if (response.type === 'info') {
          addAssistantText(response.text || '');
        } else {
          // fallback: stringify
          addAssistantText(typeof response === 'object' ? JSON.stringify(response) : String(response));
        }
      });
    } else {
      // Simple output for index.html
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const query = new FormData(form).get('q');
        if (!query) return;
        output.textContent = 'Searching...';
        const response = await processQuery(query);
        if (!response) return;
        if (typeof response === 'string') {
          output.textContent = response;
        } else if (response.type === 'trains') {
          // render a concise HTML list with links
          output.innerHTML = `Found ${response.count} train(s):<br/>`;
          response.trains.slice(0,5).forEach(t => {
            const btn = document.createElement('button');
            btn.className = 'button';
            btn.textContent = `Book ${t.number} - ${t.name}`;
            btn.addEventListener('click', () => {
              sessionStorage.setItem('selected_train', JSON.stringify({ trainId: t.id, travelDate: response.travelDate || todayISO() }));
              window.location.href = 'booking.html';
            });
            output.appendChild(document.createElement('br'));
            output.appendChild(btn);
          });
        } else {
          output.textContent = typeof response === 'object' ? JSON.stringify(response) : String(response);
        }
      });
    }
  }

  // ✅ Ticket Confirmation Page
  async function initTicketConfirmation() {
    const params = new URLSearchParams(location.search);
    const pnrFromUrl = params.get('pnr');
    const pnrFromSession = sessionStorage.getItem('confirmed_pnr');
    const bookingFromSession = sessionStorage.getItem('confirmed_booking');
    
    const pnr = pnrFromUrl || pnrFromSession;
    if (!pnr) {
      alert('No booking found. Redirecting to home...');
      window.location.href = 'index.html';
      return;
    }

    // Display booking details
    let booking = null;
    if (bookingFromSession) {
      try {
        booking = JSON.parse(bookingFromSession);
      } catch (e) {
        console.error('Error parsing booking:', e);
      }
    }

    // Try to fetch from API if available
    if (USE_API && BASE_URL) {
      const s = getSession();
      if (s && s.token) {
        try {
          const res = await fetch(`${BASE_URL}/api/bookings/my`, { headers: { 'Authorization': `Bearer ${s.token}` } });
          if (res.ok) {
            const bookings = await res.json();
            booking = bookings.find(b => (b.pnr === pnr || b.pnr === String(pnr))) || booking;
          }
        } catch (err) {
          console.error('Error fetching booking:', err);
        }
      }
    }

    // Display ticket details
    if (booking) {
      document.getElementById('pnrDisplay').textContent = booking.pnr || pnr;
      document.getElementById('trainDisplay').textContent = `${booking.trainNumber || 'N/A'} - ${booking.trainName || 'N/A'}`;
      document.getElementById('routeDisplay').textContent = `${booking.fromStation || booking.from || 'N/A'} → ${booking.toStation || booking.to || 'N/A'}`;
      document.getElementById('dateDisplay').textContent = booking.date || 'N/A';
      
      let passengerInfo = 'N/A';
      if (booking.passenger) {
        const p = typeof booking.passenger === 'string' ? JSON.parse(booking.passenger) : booking.passenger;
        passengerInfo = `${p.name || 'N/A'} (${p.count || 1} ticket${(p.count || 1) > 1 ? 's' : ''})`;
      } else if (booking.passengerJson) {
        const p = typeof booking.passengerJson === 'string' ? JSON.parse(booking.passengerJson) : booking.passengerJson;
        passengerInfo = `${p.name || 'N/A'} (${p.count || 1} ticket${(p.count || 1) > 1 ? 's' : ''})`;
      }
      document.getElementById('passengerDisplay').textContent = passengerInfo;
      
      const fare = booking.fare || 0;
      const count = (booking.passenger?.count || booking.passengerJson ? (typeof booking.passengerJson === 'string' ? JSON.parse(booking.passengerJson) : booking.passengerJson).count : 1) || 1;
      document.getElementById('amountDisplay').textContent = formatCurrency(fare * count);
    } else {
      document.getElementById('pnrDisplay').textContent = pnr;
    }

    // Generate QR code
    generateTicketQR(pnr, booking);
  }

  // Generate QR code for ticket
  async function generateTicketQR(pnr, booking = null) {
    const qrBox = document.getElementById('qrBox');
    if (!qrBox) return;

    qrBox.innerHTML = '<div class="helper">Generating QR code...</div>';

    const qrData = booking ? JSON.stringify({
      pnr: booking.pnr || pnr,
      trainName: booking.trainName || 'N/A',
      trainNumber: booking.trainNumber || 'N/A',
      from: booking.fromStation || booking.from || 'N/A',
      to: booking.toStation || booking.to || 'N/A',
      date: booking.date || 'N/A',
      status: booking.status || 'Confirmed'
    }) : `PNR:${pnr}`;

    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrData)}`;
    
    qrBox.innerHTML = `
      <img src="${qrUrl}" alt="QR Code" style="max-width:300px; border:2px solid #e5e7eb; border-radius:8px; margin:0 auto; display:block;" 
           onerror="this.onerror=null; this.src='https://chart.googleapis.com/chart?chs=300x300&cht=qr&chl=${encodeURIComponent(qrData)}';" />
    `;
  }

  // ✅ Manage Confirmations
  async function initManageConfirmations() {
    const tbody = document.querySelector('#confirmationsList');
    const noConfirmations = document.querySelector('#noConfirmations');
    if (!tbody) return;

    async function loadConfirmations() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      const s = getSession();
      if (!s || !s.token) {
        tbody.innerHTML = '<tr><td colspan="8" class="helper">Please login to view confirmations</td></tr>';
        return;
      }

      let confirmations = [];
      if (USE_API && BASE_URL) {
        try {
          const res = await fetch(`${BASE_URL}/api/ticket-confirmations`, { headers: { 'Authorization': `Bearer ${s.token}` } });
          if (res.ok) {
            confirmations = await res.json();
          }
        } catch (err) {
          console.error('Error loading confirmations:', err);
        }
      }

      tbody.innerHTML = '';
      if (confirmations.length === 0) {
        if (noConfirmations) noConfirmations.style.display = 'block';
      } else {
        if (noConfirmations) noConfirmations.style.display = 'none';
        confirmations.forEach(c => {
          const passenger = JSON.parse(c.passengerJson || '{}');
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${c.pnr}</td>
            <td>${c.trainName} (${c.trainNumber})</td>
            <td>${c.fromStation} → ${c.toStation}</td>
            <td>${c.date}</td>
            <td>${passenger.name || 'N/A'} (${passenger.count || 1})</td>
            <td>${formatCurrency(c.fare)}</td>
            <td>${new Date(c.confirmedAt).toLocaleString()}</td>
            <td><a href="ticket_confirmation.html?pnr=${c.pnr}"><button>View</button></a></td>
          `;
          tbody.appendChild(tr);
        });
      }
    }

    // Search by PNR
    window.searchByPNR = async function() {
      const pnr = document.querySelector('#searchPNR').value.trim();
      if (!pnr) {
        loadConfirmations();
        return;
      }
      const s = getSession();
      if (!s || !s.token) return;
      
      if (USE_API && BASE_URL) {
        try {
          const res = await fetch(`${BASE_URL}/api/ticket-confirmations/${pnr}`, { headers: { 'Authorization': `Bearer ${s.token}` } });
          if (res.ok) {
            const c = await res.json();
            const passenger = JSON.parse(c.passengerJson || '{}');
            tbody.innerHTML = `
              <tr>
                <td>${c.pnr}</td>
                <td>${c.trainName} (${c.trainNumber})</td>
                <td>${c.fromStation} → ${c.toStation}</td>
                <td>${c.date}</td>
                <td>${passenger.name || 'N/A'} (${passenger.count || 1})</td>
                <td>${formatCurrency(c.fare)}</td>
                <td>${new Date(c.confirmedAt).toLocaleString()}</td>
                <td><a href="ticket_confirmation.html?pnr=${c.pnr}"><button>View</button></a></td>
              </tr>
            `;
            if (noConfirmations) noConfirmations.style.display = 'none';
          } else {
            tbody.innerHTML = '<tr><td colspan="8" class="helper">Confirmation not found</td></tr>';
            if (noConfirmations) noConfirmations.style.display = 'none';
          }
        } catch (err) {
          console.error('Error searching:', err);
        }
      }
    };

    loadConfirmations();
  }

  // ✅ Seat Availability
  async function initSeatAvailability() {
    const form = document.querySelector('#availabilityForm');
    const resultsCard = document.querySelector('#resultsCard');
    const resultsDiv = document.querySelector('#availabilityResults');
    const tbody = document.querySelector('#allAvailabilityList');
    const noAvailability = document.querySelector('#noAvailability');
    const trainSelect = document.querySelector('#trainSelect');

    async function loadTrains() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      let trains = [];
      if (USE_API && BASE_URL) {
        try {
          const res = await fetch(`${BASE_URL}/api/trains`);
          if (res.ok) trains = await res.json();
        } catch (err) {
          console.error('Error loading trains:', err);
        }
      } else {
        trains = read(DB_KEYS.trains);
      }
      if (trainSelect) {
        trainSelect.innerHTML = '<option value="">Select Train</option>';
        trains.forEach(t => {
          const option = document.createElement('option');
          option.value = t.id;
          option.textContent = `${t.number} - ${t.name}`;
          trainSelect.appendChild(option);
        });
      }
    }

    async function loadAllAvailability() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      let availability = [];
      if (USE_API && BASE_URL) {
        try {
          const res = await fetch(`${BASE_URL}/api/seat-availability`);
          if (res.ok) {
            availability = await res.json();
          } else {
            console.error('Failed to load seat availability:', res.status, res.statusText);
            const errorText = await res.text();
            console.error('Error response:', errorText);
          }
        } catch (err) {
          console.error('Error loading availability:', err);
          if (tbody) {
            tbody.innerHTML = `<tr><td colspan="7" class="helper" style="color: red;">Error loading availability: ${err.message}</td></tr>`;
          }
        }
      }

      if (tbody) {
        tbody.innerHTML = '';
        if (availability.length === 0) {
          if (noAvailability) noAvailability.style.display = 'block';
        } else {
          if (noAvailability) noAvailability.style.display = 'none';
          availability.forEach(a => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td>${a.trainNumber}</td>
              <td>${a.date}</td>
              <td>${a.classType}</td>
              <td>${a.totalSeats}</td>
              <td>${a.bookedSeats}</td>
              <td><strong>${a.availableSeats}</strong></td>
              <td>${new Date(a.lastUpdated).toLocaleString()}</td>
            `;
            tbody.appendChild(tr);
          });
        }
      }
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const trainId = formData.get('trainId');
        const date = formData.get('date');
        const classType = formData.get('classType');

        if (!trainId || !date || !classType) {
          alert('Please fill all fields');
          return;
        }

        while (!API_READY) await new Promise((r) => setTimeout(r, 100));
        if (USE_API && BASE_URL) {
          try {
            const res = await fetch(`${BASE_URL}/api/seat-availability/check?trainId=${trainId}&date=${date}&classType=${classType}`);
            if (res.ok) {
              const data = await res.json();
              if (resultsDiv && resultsCard) {
                resultsCard.style.display = 'block';
                resultsDiv.innerHTML = `
                  <div class="card" style="background: #f0f9ff; border: 2px solid #0a6cf1;">
                    <h4>Seat Availability for ${data.trainNumber}</h4>
                    <div class="grid grid-2 mt-16">
                      <div>
                        <strong>Date:</strong> ${data.date}<br/>
                        <strong>Class:</strong> ${data.classType}<br/>
                        <strong>Total Seats:</strong> ${data.totalSeats}
                      </div>
                      <div>
                        <strong>Booked:</strong> ${data.bookedSeats}<br/>
                        <strong>Available:</strong> <span style="font-size: 24px; color: #0a6cf1; font-weight: bold;">${data.availableSeats}</span><br/>
                        <strong>Last Updated:</strong> ${new Date(data.lastUpdated).toLocaleString()}
                      </div>
                    </div>
                  </div>
                `;
              }
            } else {
              alert('Error checking availability');
            }
          } catch (err) {
            console.error('Error:', err);
            alert('Error checking availability');
          }
        }
      });
    }

    window.clearResults = function() {
      if (resultsCard) resultsCard.style.display = 'none';
      if (form) form.reset();
    };

    loadTrains();
    loadAllAvailability();
  }

  // ✅ Cancellations
  async function initCancellations() {
    const tbody = document.querySelector('#cancellationsList');
    const noCancellations = document.querySelector('#noCancellations');
    if (!tbody) return;

    async function loadCancellations() {
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      const s = getSession();
      if (!s || !s.token) {
        tbody.innerHTML = '<tr><td colspan="10" class="helper">Please login to view cancellations</td></tr>';
        return;
      }

      let cancellations = [];
      if (USE_API && BASE_URL) {
        try {
          const res = await fetch(`${BASE_URL}/api/cancellations`, { headers: { 'Authorization': `Bearer ${s.token}` } });
          if (res.ok) {
            cancellations = await res.json();
            console.log('Cancellations loaded:', cancellations.length);
          } else {
            console.error('Failed to load cancellations:', res.status, res.statusText);
            const errorText = await res.text();
            console.error('Error response:', errorText);
            if (res.status === 401) {
              tbody.innerHTML = '<tr><td colspan="10" class="helper" style="color: red;">Please login to view cancellations</td></tr>';
              return;
            }
          }
        } catch (err) {
          console.error('Error loading cancellations:', err);
          tbody.innerHTML = `<tr><td colspan="10" class="helper" style="color: red;">Error loading cancellations: ${err.message}</td></tr>`;
          return;
        }
      }

      tbody.innerHTML = '';
      if (cancellations.length === 0) {
        if (noCancellations) noCancellations.style.display = 'block';
      } else {
        if (noCancellations) noCancellations.style.display = 'none';
        cancellations.forEach(c => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${c.pnr}</td>
            <td>${c.trainName} (${c.trainNumber})</td>
            <td>${c.fromStation} → ${c.toStation}</td>
            <td>${c.date}</td>
            <td>${formatCurrency(c.fare)}</td>
            <td>${formatCurrency(c.refundAmount || 0)}</td>
            <td>${c.cancellationReason || 'N/A'}</td>
            <td>${c.cancelledBy}</td>
            <td><span class="pill ${c.status === 'Refunded' ? 'green' : c.status === 'Processing' ? 'yellow' : 'red'}">${c.status}</span></td>
            <td>${new Date(c.cancelledAt).toLocaleString()}</td>
          `;
          tbody.appendChild(tr);
        });
      }
    }

    loadCancellations();
  }

  // ✅ QR Code Generator
  function initQRCode() {
    const btn = document.querySelector('#qrBtn');
    const input = document.querySelector('#pnrInput');
    const box = document.querySelector('#qrBox');
    if (!btn || !input || !box) {
      console.log('QR Code elements not found');
      return;
    }

    async function generateQR(pnr) {
      console.log('Generating QR for PNR:', pnr);
      box.innerHTML = '<div class="helper">Loading...</div>';
      
      while (!API_READY) await new Promise((r) => setTimeout(r, 100));
      
      // Try to fetch booking details
      let booking = null;
      if (USE_API && BASE_URL) {
        const s = getSession();
        if (s && s.token) {
          try {
            console.log('Fetching bookings from API...');
            const res = await fetch(`${BASE_URL}/api/bookings/my`, { headers: { 'Authorization': `Bearer ${s.token}` } });
            if (res.ok) {
              const bookings = await res.json();
              console.log('Bookings received:', bookings.length);
              booking = bookings.find(b => (b.pnr === pnr || b.pnr === String(pnr)));
              if (booking) {
                console.log('Booking found:', booking);
              } else {
                console.log('Booking not found for PNR:', pnr);
              }
            }
          } catch (err) {
            console.error('Error fetching booking:', err);
          }
        } else {
          console.log('No session token, searching without authentication');
        }
      } else {
        const bookings = read(DB_KEYS.bookings);
        booking = bookings.find(b => (b.pnr === pnr || b.pnr === String(pnr)));
      }
      
      // Generate QR code using Google Charts API
      const qrData = booking ? JSON.stringify({
        pnr: booking.pnr,
        trainName: booking.trainName || booking.trainName,
        from: booking.fromStation || booking.from,
        to: booking.toStation || booking.to,
        date: booking.date,
        status: booking.status
      }) : `PNR:${pnr}`;
      
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrData)}`;
      
      console.log('QR URL generated:', qrUrl);
      
      box.innerHTML = `
        <div style="text-align:center;">
          <img src="${qrUrl}" alt="QR Code" style="max-width:300px; border:2px solid #e5e7eb; border-radius:8px; margin:0 auto; display:block;" 
               onerror="this.onerror=null; this.src='https://chart.googleapis.com/chart?chs=300x300&cht=qr&chl=${encodeURIComponent(qrData)}';" />
          ${booking ? `<div class="mt-16 helper"><strong>${booking.trainName || 'Train'}</strong><br/>${booking.fromStation || booking.from || 'N/A'} → ${booking.toStation || booking.to || 'N/A'}<br/>Date: ${booking.date || 'N/A'}<br/>Status: ${booking.status || 'N/A'}</div>` : `<div class="mt-16 helper">PNR: ${pnr}<br/><small>Note: Booking details not found. QR code generated for PNR only.</small></div>`}
        </div>
      `;
    }

    btn.addEventListener('click', async () => {
      const pnr = input.value.trim();
      if (!pnr) {
        alert('Please enter a PNR number');
        return;
      }
      await generateQR(pnr);
    });
    
    input.addEventListener('keypress', async (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const pnr = input.value.trim();
        if (!pnr) {
          alert('Please enter a PNR number');
          return;
        }
        await generateQR(pnr);
      }
    });
  }

  // ✅ Simple init flow
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', async () => {
      seed();
      await checkBackend();
      initNav();
      const page = document.body.getAttribute("data-page");
      switch (page) {
        case "register":
          initRegister();
          break;
        case "login":
          initLogin();
          break;
        case "search":
          initSearch();
          break;
        case "booking":
          initBooking();
          break;
        case "payment":
          initPayment();
          break;
        case "mybookings":
          initMyBookings();
          break;
        case "ticket_confirmation":
          initTicketConfirmation();
          break;
        case "contact":
          initContact();
          break;
        case "admin_dashboard":
          initAdminDashboard();
          break;
        case "manage_trains":
          initManageTrains();
          break;
        case "manage_users":
          initManageUsers();
          break;
        case "manage_bookings":
          initManageBookings();
          break;
        case "reports":
          initReports();
          break;
        case "assistant":
          initAssistant();
          break;
        case "home":
          // Ensure assistant and QR tools are available on the home page
          initAssistant();
          initQRCode();
          break;
        case "manage_confirmations":
          initManageConfirmations();
          break;
        case "seat_availability":
          initSeatAvailability();
          break;
        case "cancellations":
          initCancellations();
          break;
        default:
          // Initialize features on index.html (no data-page attribute)
          if (!page) {
            setTimeout(() => {
              initAssistant();
              initQRCode();
            }, 100);
          }
          break;
      }
    });
  } else {
    // DOM already loaded
    (async () => {
      seed();
      await checkBackend();
      initNav();
      const page = document.body.getAttribute("data-page");
      switch (page) {
        case "register":
          initRegister();
          break;
        case "login":
          initLogin();
          break;
        case "search":
          initSearch();
          break;
        case "booking":
          initBooking();
          break;
        case "payment":
          initPayment();
          break;
        case "mybookings":
          initMyBookings();
          break;
        case "ticket_confirmation":
          initTicketConfirmation();
          break;
        case "contact":
          initContact();
          break;
        case "admin_dashboard":
          initAdminDashboard();
          break;
        case "manage_trains":
          initManageTrains();
          break;
        case "manage_users":
          initManageUsers();
          break;
        case "manage_bookings":
          initManageBookings();
          break;
        case "reports":
          initReports();
          break;
        case "assistant":
          initAssistant();
          break;
        case "home":
          // Ensure assistant and QR tools are available on the home page
          initAssistant();
          initQRCode();
          break;
        case "manage_confirmations":
          initManageConfirmations();
          break;
        case "seat_availability":
          initSeatAvailability();
          break;
        case "cancellations":
          initCancellations();
          break;
        default:
          // Initialize features on index.html (no data-page attribute)
          if (!page) {
            // Delay initialization to ensure DOM is ready
            setTimeout(() => {
              initAssistant();
              initQRCode();
            }, 100);
          }
          break;
      }
    })();
  }
})();
