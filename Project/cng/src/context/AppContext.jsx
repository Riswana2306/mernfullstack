import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FUEL_RATES, STATIONS } from "../data/stations";
import { TRANSLATIONS } from "../data/translations";
import {
  formatINR,
  generateId,
  hashPassword,
  normalizeVehicle,
  validateEmail,
  validateUpiId,
} from "../utils/helpers";
import {
  createCancellationRefundRequest,
} from "../services/paymentService";
import {
  generateOtp,
  sendBookingConfirmationEmail,
  sendOneHourReminderEmail,
  sendOtpEmail,
} from "../services/emailService";
import {
  getOneHourReminderTime,
  isReminderDue,
} from "../services/reminderService";

const STORAGE_KEYS = {
  bookings: "qf_chennai_bookings_v5",
  txns: "qf_chennai_txns_v5",
  upi: "qf_chennai_user_upi_v5",
  lang: "qf_chennai_lang_v5",
  theme: "qf_chennai_theme_v5",
  users: "qf_chennai_users_v5",
  vendors: "qf_chennai_vendors_v5",
  session: "qf_chennai_session_v5",
  adminCreds: "qf_chennai_admin_creds_v5",
  adminSession: "qf_chennai_admin_session_v5",
  merchant: "qf_chennai_merchant_account_v5",
  emailConfig: "qf_chennai_emailjs_config_v5",
  emailLogs: "qf_chennai_email_logs_v5",
  fuelRates: "qf_chennai_fuel_rates_v5",
  customStations: "qf_chennai_custom_stations_v5",
  stationOverrides: "qf_chennai_station_overrides_v5",
};

const DEFAULT_MERCHANT_ACCOUNT = {
  upiId: "riswanabarvin090-2@okicici",
  payeeName: "QuickFuel Chennai",
  accountHolder: "",
  bankName: "",
  accountLast4: "",
  ifsc: "",
  isMerchant: false,
  mc: "",
  linkedAt: null,
};

const DEFAULT_EMAIL_CONFIG = {
  enabled: false,
  serviceId: "",
  publicKey: "",
  templateId: "",
  otpTemplateId: "",
  reminderTemplateId: "",
};

const DEFAULT_ADMIN_EMAIL = "admin@quickfuel.in";
const DEFAULT_ADMIN_DEMO_PASS = "admin123";

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => readJSON(STORAGE_KEYS.lang, "en"));
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const [theme, setTheme] = useState(() => readJSON(STORAGE_KEYS.theme, "light"));
  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const [bookings, setBookings] = useState(() =>
    readJSON(STORAGE_KEYS.bookings, [])
  );
  const [transactions, setTransactions] = useState(() =>
    readJSON(STORAGE_KEYS.txns, [])
  );
  const [defaultUpiId, setDefaultUpiId] = useState(() =>
    readJSON(STORAGE_KEYS.upi, "")
  );

  // Auth & Accounts
  const [users, setUsers] = useState(() => readJSON(STORAGE_KEYS.users, []));
  const [vendors, setVendors] = useState(() => readJSON(STORAGE_KEYS.vendors, []));
  const [currentUserId, setCurrentUserId] = useState(() =>
    readJSON(STORAGE_KEYS.session, null)
  );
  const [adminCreds, setAdminCreds] = useState(() =>
    readJSON(STORAGE_KEYS.adminCreds, null)
  );
  const [isAdmin, setIsAdmin] = useState(() =>
    readJSON(STORAGE_KEYS.adminSession, false)
  );

  // Linked Owner / Merchant Bank & UPI Account
  const [merchantAccount, setMerchantAccount] = useState(() => {
    const saved = readJSON(STORAGE_KEYS.merchant, {});
    return {
      ...DEFAULT_MERCHANT_ACCOUNT,
      ...saved,
      upiId: saved?.upiId?.trim() || DEFAULT_MERCHANT_ACCOUNT.upiId,
    };
  });

  // EmailJS & Logs
  const [emailConfig, setEmailConfig] = useState(() => ({
    ...DEFAULT_EMAIL_CONFIG,
    ...readJSON(STORAGE_KEYS.emailConfig, {}),
  }));
  const [emailLogs, setEmailLogs] = useState(() =>
    readJSON(STORAGE_KEYS.emailLogs, [])
  );
  const [outboxOpen, setOutboxOpen] = useState(false);

  // Editable Fuel Rates & Stations (Admin panel)
  const [customFuelPrices, setCustomFuelPrices] = useState(() =>
    readJSON(STORAGE_KEYS.fuelRates, {})
  );
  const [customStations, setCustomStations] = useState(() =>
    readJSON(STORAGE_KEYS.customStations, [])
  );
  const [stationOverrides, setStationOverrides] = useState(() =>
    readJSON(STORAGE_KEYS.stationOverrides, {})
  );

  // In-memory OTP records (keyed by lowercase email + purpose)
  const otpStoreRef = useRef({});

  // Toast
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type, id: Date.now() });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4200);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));
  }, [bookings]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.txns, JSON.stringify(transactions));
  }, [transactions]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.upi, JSON.stringify(defaultUpiId));
  }, [defaultUpiId]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.lang, JSON.stringify(lang));
  }, [lang]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }, [users]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.vendors, JSON.stringify(vendors));
  }, [vendors]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(currentUserId));
  }, [currentUserId]);
  useEffect(() => {
    if (adminCreds) {
      localStorage.setItem(STORAGE_KEYS.adminCreds, JSON.stringify(adminCreds));
    }
  }, [adminCreds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.adminSession, JSON.stringify(isAdmin));
  }, [isAdmin]);
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.merchant,
      JSON.stringify(merchantAccount)
    );
  }, [merchantAccount]);
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.emailConfig,
      JSON.stringify(emailConfig)
    );
  }, [emailConfig]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.emailLogs, JSON.stringify(emailLogs));
  }, [emailLogs]);
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.fuelRates,
      JSON.stringify(customFuelPrices)
    );
  }, [customFuelPrices]);
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.customStations,
      JSON.stringify(customStations)
    );
  }, [customStations]);
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.stationOverrides,
      JSON.stringify(stationOverrides)
    );
  }, [stationOverrides]);

  // Seed default Admin hash once (local demo setup)
  useEffect(() => {
    if (adminCreds) return;
    let active = true;
    hashPassword(DEFAULT_ADMIN_DEMO_PASS, "qf_admin_v5").then((passHash) => {
      if (!active) return;
      setAdminCreds({
        email: DEFAULT_ADMIN_EMAIL,
        salt: "qf_admin_v5",
        passHash,
        isDefault: true,
      });
    });
    return () => {
      active = false;
    };
  }, [adminCreds]);

  // Merged Fuel Rates
  const fuelRates = useMemo(() => {
    return Object.keys(FUEL_RATES).reduce((acc, k) => {
      const override = customFuelPrices[k];
      acc[k] = {
        ...FUEL_RATES[k],
        price:
          typeof override === "number" && override > 0
            ? override
            : FUEL_RATES[k].price,
      };
      return acc;
    }, {});
  }, [customFuelPrices]);

  // Merged Stations
  const allStations = useMemo(() => {
    const base = STATIONS.map((s) => {
      const ov = stationOverrides[s.id];
      return ov ? { ...s, ...ov } : s;
    });
    return [...base, ...customStations];
  }, [customStations, stationOverrides]);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  // Append email log helper
  const appendEmailLog = useCallback((entry) => {
    setEmailLogs((prev) => [entry, ...prev].slice(0, 120));
  }, []);

  // === OTP Helpers ===
  const requestEmailOtp = useCallback(
    async ({ email, name = "Customer", purpose = "Email Verification" }) => {
      const cleanEmail = (email || "").trim().toLowerCase();
      if (!validateEmail(cleanEmail)) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      const key = `${cleanEmail}::${purpose}`;
      const existing = otpStoreRef.current[key];
      const now = Date.now();
      if (existing && now - existing.sentAt < 25000) {
        const waitSec = Math.ceil((25000 - (now - existing.sentAt)) / 1000);
        return {
          ok: false,
          error: `Please wait ${waitSec}s before requesting another OTP.`,
        };
      }

      const code = generateOtp();
      otpStoreRef.current[key] = {
        code,
        expiresAt: now + 5 * 60 * 1000,
        sentAt: now,
        attempts: 0,
      };

      const logEntry = await sendOtpEmail({
        toEmail: cleanEmail,
        recipientName: name,
        otp: code,
        purpose,
        emailConfig,
      });
      appendEmailLog(logEntry);

      if (logEntry.deliveryMode === "EMAILJS_LIVE") {
        showToast(`OTP sent to ${cleanEmail}! Check your inbox.`);
      } else {
        showToast(`Demo OTP generated for ${cleanEmail} — view in Outbox / banner.`);
      }

      return {
        ok: true,
        deliveryMode: logEntry.deliveryMode,
        demoOtp: logEntry.deliveryMode === "EMAILJS_LIVE" ? null : code,
        expiresInSec: 300,
        error: logEntry.error || null,
      };
    },
    [appendEmailLog, emailConfig, showToast]
  );

  const verifyEmailOtp = useCallback(({ email, purpose = "Email Verification", code }) => {
    const cleanEmail = (email || "").trim().toLowerCase();
    const key = `${cleanEmail}::${purpose}`;
    const record = otpStoreRef.current[key];
    if (!record) {
      return { ok: false, error: "No OTP requested for this email. Click Send OTP first." };
    }
    if (Date.now() > record.expiresAt) {
      delete otpStoreRef.current[key];
      return { ok: false, error: "OTP has expired (5 min). Please request a new OTP." };
    }
    if (record.attempts >= 5) {
      delete otpStoreRef.current[key];
      return { ok: false, error: "Too many wrong attempts. Please request a new OTP." };
    }
    if (record.code !== String(code || "").trim()) {
      record.attempts += 1;
      return {
        ok: false,
        error: `Incorrect OTP. ${5 - record.attempts} attempts left.`,
      };
    }
    delete otpStoreRef.current[key];
    return { ok: true };
  }, []);

  // === User Auth ===
  const registerUser = useCallback(
    async ({ name, email, phone, vehicleNumber = "", password }) => {
      const cleanEmail = (email || "").trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: "An account with this email already exists." };
      }
      const salt = generateId("SLT");
      const passHash = await hashPassword(password, salt);
      const newUser = {
        id: generateId("USR"),
        name: name.trim(),
        email: cleanEmail,
        phone: (phone || "").trim(),
        vehicleNumber: normalizeVehicle(vehicleNumber),
        salt,
        passHash,
        password,
        status: "Active",
        emailVerified: true,
        createdAt: new Date().toISOString(),
      };
      setUsers((prev) => [newUser, ...prev]);
      setCurrentUserId(newUser.id);
      showToast(`Welcome ${newUser.name}! Account registered & logged in.`);
      return { ok: true, user: newUser };
    },
    [users, showToast]
  );

  const loginUserWithPassword = useCallback(
    async ({ identifier, password }) => {
      const idTrim = (identifier || "").trim().toLowerCase();
      const user = users.find(
        (u) => u.email.toLowerCase() === idTrim || u.phone === idTrim.replace(/\D/g, "")
      );
      if (!user) {
        return { ok: false, error: "No user account found with that email or mobile." };
      }
      const candidateHash = await hashPassword(password, user.salt);
      if (candidateHash !== user.passHash) {
        return { ok: false, error: "Incorrect password. Please try again or use OTP Login." };
      }
      if (user.status === "Inactive") {
        return { ok: false, error: "Your account is Inactive. Please contact Admin." };
      }
      setCurrentUserId(user.id);
      showToast(`Welcome back, ${user.name}!`);
      return { ok: true, user };
    },
    [users, showToast]
  );

  const loginUserWithEmail = useCallback(
    (email) => {
      const cleanEmail = (email || "").trim().toLowerCase();
      const user = users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!user) {
        return { ok: false, error: "No registered account found for this email." };
      }
      setCurrentUserId(user.id);
      showToast(`Logged in via OTP as ${user.name}!`);
      return { ok: true, user };
    },
    [users, showToast]
  );

  const logoutUser = useCallback(() => {
    setCurrentUserId(null);
    showToast("Logged out successfully.");
  }, [showToast]);

  const updateUserProfile = useCallback(
    ({ name, phone, vehicleNumber }) => {
      if (!currentUserId) return { ok: false, error: "Please log in first." };
      const cleanName = (name || "").trim();
      const cleanPhone = (phone || "").replace(/\D/g, "").slice(0, 10);
      if (cleanName.length < 2) {
        return { ok: false, error: "Please enter a valid full name." };
      }
      if (cleanPhone.length !== 10) {
        return { ok: false, error: "Please enter a valid 10-digit mobile number." };
      }
      const cleanVehicle = normalizeVehicle(vehicleNumber || "");
      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUserId
            ? {
                ...u,
                name: cleanName,
                phone: cleanPhone,
                vehicleNumber: cleanVehicle,
                updatedAt: new Date().toISOString(),
              }
            : u
        )
      );
      showToast("Profile details updated & saved to localStorage!");
      return { ok: true };
    },
    [currentUserId, showToast]
  );

  // === Admin Auth ===
  const loginAdmin = useCallback(
    async ({ email, password }) => {
      const cleanEmail = (email || "").trim().toLowerCase();
      if (!adminCreds) {
        return { ok: false, error: "Admin setup still loading, try again." };
      }
      const candidate = await hashPassword(password, adminCreds.salt);
      if (cleanEmail !== adminCreds.email.toLowerCase() || candidate !== adminCreds.passHash) {
        return { ok: false, error: "Invalid admin email or password." };
      }
      setIsAdmin(true);
      showToast("Signed in to Admin Panel.");
      return { ok: true };
    },
    [adminCreds, showToast]
  );

  const logoutAdmin = useCallback(() => {
    setIsAdmin(false);
    showToast("Signed out of Admin Panel.");
  }, [showToast]);

  // === Unified Login (Single page: Admin password -> Admin, User password -> User Dashboard) ===
  const loginUnified = useCallback(
    async ({ identifier = "", password = "" }) => {
      const idTrim = identifier.trim().toLowerCase();
      const idDigits = idTrim.replace(/\D/g, "");
      if (!password) {
        return { ok: false, error: "Please enter your password." };
      }

      // 1) Check Admin credentials first
      if (adminCreds) {
        const admCandidate = await hashPassword(password, adminCreds.salt);
        const matchesAdminPass = admCandidate === adminCreds.passHash;
        const matchesAdminId =
          !idTrim ||
          idTrim === "admin" ||
          idTrim === adminCreds.email.toLowerCase();

        if (matchesAdminPass && matchesAdminId) {
          setIsAdmin(true);
          showToast("Admin password verified — opening Admin Panel!");
          return { ok: true, role: "admin" };
        }
      }

      // 2) Check User credentials (match email or 10-digit mobile)
      if (idTrim) {
        const user = users.find(
          (u) =>
            u.email.toLowerCase() === idTrim ||
            (idDigits.length >= 10 && u.phone === idDigits)
        );
        if (user) {
          const candidateHash = await hashPassword(password, user.salt);
          const matchesPlain = Boolean(user.password && user.password === password);
          if (candidateHash !== user.passHash && !matchesPlain) {
            return { ok: false, error: "Incorrect password. Please try again." };
          }
          if (user.status === "Inactive") {
            return {
              ok: false,
              error: "Your account is Inactive. Please contact Admin to activate it.",
            };
          }
          setCurrentUserId(user.id);
          showToast(`Welcome back, ${user.name}!`);
          return { ok: true, role: "user", user };
        }
      } else {
        // Password-only fallback check against users
        for (const u of users) {
          const candidateHash = await hashPassword(password, u.salt);
          if (candidateHash === u.passHash || (u.password && u.password === password)) {
            if (u.status === "Inactive") {
              return {
                ok: false,
                error: "Your account is Inactive. Please contact Admin to activate it.",
              };
            }
            setCurrentUserId(u.id);
            showToast(`Welcome back, ${u.name}!`);
            return { ok: true, role: "user", user: u };
          }
        }
      }

      return { ok: false, error: "Invalid email/mobile or password." };
    },
    [adminCreds, users, showToast]
  );

  // === Admin: User Management CRUD ===
  const adminAddUser = useCallback(
    async ({ name, email, phone, vehicleNumber = "", password, status = "Active" }) => {
      const cleanEmail = (email || "").trim().toLowerCase();
      if (!name?.trim() || name.trim().length < 2) {
        return { ok: false, error: "Enter a valid full name." };
      }
      if (!validateEmail(cleanEmail)) {
        return { ok: false, error: "Enter a valid email address." };
      }
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: "A user with this email already exists." };
      }
      if (!password || password.length < 4) {
        return { ok: false, error: "Password must be at least 4 characters." };
      }
      const salt = generateId("SLT");
      const passHash = await hashPassword(password, salt);
      const newUser = {
        id: generateId("USR"),
        name: name.trim(),
        email: cleanEmail,
        phone: (phone || "").replace(/\D/g, "").slice(0, 10),
        vehicleNumber: normalizeVehicle(vehicleNumber),
        salt,
        passHash,
        password,
        status: status === "Inactive" ? "Inactive" : "Active",
        emailVerified: true,
        createdAt: new Date().toISOString(),
      };
      setUsers((prev) => [newUser, ...prev]);
      showToast(`Added user: ${newUser.name}`);
      return { ok: true, user: newUser };
    },
    [users, showToast]
  );

  const adminUpdateUser = useCallback(
    async (userId, { name, email, phone, vehicleNumber = "", password, status }) => {
      const target = users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: "User not found." };
      const cleanEmail = (email || target.email).trim().toLowerCase();
      if (!validateEmail(cleanEmail)) {
        return { ok: false, error: "Enter a valid email address." };
      }
      if (users.some((u) => u.id !== userId && u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: "Another user already uses this email." };
      }
      let nextSalt = target.salt;
      let nextHash = target.passHash;
      let nextPlain = target.password;
      if (password && password.trim()) {
        if (password.trim().length < 4) {
          return { ok: false, error: "Password must be at least 4 characters." };
        }
        nextSalt = generateId("SLT");
        nextHash = await hashPassword(password.trim(), nextSalt);
        nextPlain = password.trim();
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                name: (name ?? u.name).trim(),
                email: cleanEmail,
                phone: (phone ?? u.phone).replace(/\D/g, "").slice(0, 10),
                vehicleNumber: normalizeVehicle(vehicleNumber),
                salt: nextSalt,
                passHash: nextHash,
                password: nextPlain,
                status: status === "Inactive" ? "Inactive" : "Active",
                updatedAt: new Date().toISOString(),
              }
            : u
        )
      );
      showToast("User details updated!");
      return { ok: true };
    },
    [users, showToast]
  );

  const adminToggleUserStatus = useCallback(
    (userId) => {
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== userId) return u;
          const next = u.status === "Inactive" ? "Active" : "Inactive";
          showToast(`${u.name} marked as ${next}.`);
          return { ...u, status: next };
        })
      );
    },
    [showToast]
  );

  const adminDeleteUser = useCallback(
    (userId) => {
      const target = users.find((u) => u.id === userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      if (currentUserId === userId) setCurrentUserId(null);
      showToast(`Deleted user${target ? `: ${target.name}` : ""}.`, "error");
    },
    [users, currentUserId, showToast]
  );

  // === Admin: Vendor Management CRUD ===
  const adminAddVendor = useCallback(
    ({ name, username, email, phone, company = "", password = "", status = "Active" }) => {
      const cleanUsername = (username || "").trim();
      if (!name?.trim() || name.trim().length < 2) {
        return { ok: false, error: "Enter a valid vendor name." };
      }
      if (!cleanUsername || cleanUsername.length < 3) {
        return { ok: false, error: "Enter a username (min 3 characters)." };
      }
      if (vendors.some((v) => v.username.toLowerCase() === cleanUsername.toLowerCase())) {
        return { ok: false, error: "This vendor username already exists." };
      }
      if (email && !validateEmail(email.trim())) {
        return { ok: false, error: "Enter a valid email address." };
      }
      const newVendor = {
        id: generateId("VND"),
        name: name.trim(),
        username: cleanUsername,
        email: (email || "").trim().toLowerCase(),
        phone: (phone || "").replace(/\D/g, "").slice(0, 10),
        company: (company || "").trim(),
        password: (password || "").trim(),
        status: status === "Inactive" ? "Inactive" : "Active",
        createdAt: new Date().toISOString(),
      };
      setVendors((prev) => [newVendor, ...prev]);
      showToast(`Added vendor: ${newVendor.name}`);
      return { ok: true, vendor: newVendor };
    },
    [vendors, showToast]
  );

  const adminUpdateVendor = useCallback(
    (vendorId, { name, username, email, phone, company = "", password, status }) => {
      const target = vendors.find((v) => v.id === vendorId);
      if (!target) return { ok: false, error: "Vendor not found." };
      const cleanUsername = (username ?? target.username).trim();
      if (
        vendors.some(
          (v) => v.id !== vendorId && v.username.toLowerCase() === cleanUsername.toLowerCase()
        )
      ) {
        return { ok: false, error: "Another vendor already uses this username." };
      }
      setVendors((prev) =>
        prev.map((v) =>
          v.id === vendorId
            ? {
                ...v,
                name: (name ?? v.name).trim(),
                username: cleanUsername,
                email: (email ?? v.email).trim().toLowerCase(),
                phone: (phone ?? v.phone).replace(/\D/g, "").slice(0, 10),
                company: (company ?? v.company).trim(),
                password:
                  password !== undefined && password !== ""
                    ? password.trim()
                    : v.password,
                status: status === "Inactive" ? "Inactive" : "Active",
                updatedAt: new Date().toISOString(),
              }
            : v
        )
      );
      showToast("Vendor details updated!");
      return { ok: true };
    },
    [vendors, showToast]
  );

  const adminToggleVendorStatus = useCallback(
    (vendorId) => {
      setVendors((prev) =>
        prev.map((v) => {
          if (v.id !== vendorId) return v;
          const next = v.status === "Inactive" ? "Active" : "Inactive";
          showToast(`${v.name} marked as ${next}.`);
          return { ...v, status: next };
        })
      );
    },
    [showToast]
  );

  const adminDeleteVendor = useCallback(
    (vendorId) => {
      const target = vendors.find((v) => v.id === vendorId);
      setVendors((prev) => prev.filter((v) => v.id !== vendorId));
      showToast(`Deleted vendor${target ? `: ${target.name}` : ""}.`, "error");
    },
    [vendors, showToast]
  );

  const updateAdminCredentials = useCallback(
    async ({ email, newPassword }) => {
      const cleanEmail = (email || "").trim().toLowerCase();
      if (!validateEmail(cleanEmail)) {
        return { ok: false, error: "Enter a valid admin email." };
      }
      if (!newPassword || newPassword.length < 6) {
        return { ok: false, error: "Password must be at least 6 characters." };
      }
      const salt = generateId("ADM");
      const passHash = await hashPassword(newPassword, salt);
      setAdminCreds({ email: cleanEmail, salt, passHash, isDefault: false });
      showToast("Admin credentials updated!");
      return { ok: true };
    },
    [showToast]
  );

  // === Linked Merchant UPI / Bank Account ===
  const saveMerchantAccount = useCallback(
    (acct) => {
      const cleanUpi = (acct.upiId || "").trim();
      if (cleanUpi && !validateUpiId(cleanUpi)) {
        return {
          ok: false,
          error: "Enter a valid UPI ID (e.g. name@okaxis, 9876543210@ybl, shop@okhdfcbank).",
        };
      }
      const updated = {
        upiId: cleanUpi,
        payeeName: (acct.payeeName || "QuickFuel Chennai").trim(),
        accountHolder: (acct.accountHolder || "").trim(),
        bankName: (acct.bankName || "").trim(),
        accountLast4: (acct.accountLast4 || "").replace(/\D/g, "").slice(-4),
        ifsc: (acct.ifsc || "").trim().toUpperCase().slice(0, 11),
        isMerchant: Boolean(acct.isMerchant),
        mc: (acct.mc || "").replace(/\D/g, "").slice(0, 4),
        linkedAt: cleanUpi ? new Date().toISOString() : null,
      };
      setMerchantAccount(updated);
      showToast(
        cleanUpi
          ? `Linked UPI account: ${cleanUpi}`
          : "Cleared linked UPI account."
      );
      return { ok: true, account: updated };
    },
    [showToast]
  );

  // === EmailJS Config ===
  const saveEmailConfig = useCallback(
    (cfg) => {
      setEmailConfig((prev) => ({ ...prev, ...cfg }));
      showToast(
        cfg.enabled
          ? "Saved EmailJS live email settings!"
          : "Saved Email settings (Demo Outbox active)."
      );
    },
    [showToast]
  );

  // === Booking Finalization + Confirmation Email + 1-Hr Reminder Scheduling ===
  const finalizeBooking = useCallback(
    async (draft, payment) => {
      const remindAt = getOneHourReminderTime(draft.date, draft.time);
      const confirmedBooking = {
        ...draft,
        userId: currentUser?.id || null,
        payment,
        reminder: draft.email
          ? {
              email: draft.email,
              scheduledFor: remindAt ? remindAt.toISOString() : null,
              status: "Scheduled",
              sentAt: null,
              deliveryMode: null,
            }
          : null,
      };

      setBookings((prev) => [confirmedBooking, ...prev]);

      if (
        payment.status.startsWith("UTR Submitted") ||
        payment.status === "Awaiting Phone Payment"
      ) {
        setTransactions((prev) => [
          {
            txnId: payment.txnId,
            utr: payment.utr,
            method: payment.method,
            gpayPhone: payment.gpayPhone,
            upiId: payment.upiId,
            payeeUpiId: payment.payeeUpiId || merchantAccount.upiId || null,
            vehicle: confirmedBooking.vehicle,
            email: confirmedBooking.email || null,
            amount: payment.amount,
            status: payment.status,
            verified: false,
            bookingId: confirmedBooking.id,
            note: `${confirmedBooking.fuel} at ${confirmedBooking.stationShort} (${confirmedBooking.date} ${confirmedBooking.time})`,
            timestamp: payment.timestamp,
          },
          ...prev,
        ]);
        if (payment.upiId && !defaultUpiId) setDefaultUpiId(payment.upiId);
      }

      if (confirmedBooking.email) {
        const confirmLog = await sendBookingConfirmationEmail({
          booking: confirmedBooking,
          emailConfig,
        });
        appendEmailLog(confirmLog);
      }

      showToast(
        payment.status.startsWith("UTR Submitted")
          ? `UTR submitted for ${formatINR(payment.amount)} — pending admin verify!`
          : payment.status === "Awaiting Phone Payment"
            ? `Slot saved! Complete ${formatINR(payment.amount)} on your phone's UPI app.`
            : `Slot reserved at ${confirmedBooking.stationShort}! Pay at station.`
      );

      return confirmedBooking;
    },
    [appendEmailLog, currentUser, defaultUpiId, emailConfig, merchantAccount.upiId, showToast]
  );

  // === Manual or Auto 1-Hour Reminder Dispatch ===
  const triggerReminderNow = useCallback(
    async (bookingId, isManualTest = false) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target || !target.email) {
        showToast("No email address attached to this booking.", "error");
        return null;
      }
      const logEntry = await sendOneHourReminderEmail({
        booking: target,
        emailConfig,
        isManualTest,
      });
      appendEmailLog(logEntry);

      if (!isManualTest) {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  reminder: {
                    ...b.reminder,
                    status: "Sent",
                    sentAt: logEntry.timestamp,
                    deliveryMode: logEntry.deliveryMode,
                  },
                }
              : b
          )
        );
      }

      showToast(
        logEntry.deliveryMode === "EMAILJS_LIVE"
          ? `1-hr reminder email sent to ${target.email}!`
          : `1-hr reminder queued for ${target.email} (view in Outbox)!`
      );
      return logEntry;
    },
    [appendEmailLog, bookings, emailConfig, showToast]
  );

  // Automatic 15-second background scheduler (fires reminders 1 hour before slot while app is open)
  const bookingsRef = useRef(bookings);
  useEffect(() => {
    bookingsRef.current = bookings;
  }, [bookings]);
  const processingReminderIdsRef = useRef(new Set());

  useEffect(() => {
    const checkDueReminders = async () => {
      const nowMs = Date.now();
      const dueList = bookingsRef.current.filter(
        (b) =>
          isReminderDue(b, nowMs) && !processingReminderIdsRef.current.has(b.id)
      );
      for (const b of dueList) {
        processingReminderIdsRef.current.add(b.id);
        try {
          const logEntry = await sendOneHourReminderEmail({
            booking: b,
            emailConfig,
            isManualTest: false,
          });
          appendEmailLog(logEntry);
          setBookings((prev) =>
            prev.map((item) =>
              item.id === b.id
                ? {
                    ...item,
                    reminder: {
                      ...item.reminder,
                      status: "Sent",
                      sentAt: logEntry.timestamp,
                      deliveryMode: logEntry.deliveryMode,
                    },
                  }
                : item
            )
          );
          showToast(
            `⏰ 1-Hr Reminder sent to ${b.email} for ${b.stationShort} (${b.time})!`
          );
        } finally {
          processingReminderIdsRef.current.delete(b.id);
        }
      }
    };

    checkDueReminders();
    const timer = setInterval(checkDueReminders, 15000);
    return () => clearInterval(timer);
  }, [appendEmailLog, emailConfig, showToast]);

  // === Booking Actions ===
  const cancelBooking = useCallback(
    (id) => {
      const target = bookings.find((b) => b.id === id);
      if (!target || target.status !== "Confirmed") return;

      const hadPaidOrUtr =
        target.payment.status.startsWith("UTR Submitted") ||
        target.payment.status.startsWith("Paid / Verified");

      if (hadPaidOrUtr) {
        const refundReq = createCancellationRefundRequest({ booking: target });
        setBookings((prev) =>
          prev.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: "Cancelled",
                  payment: {
                    ...b.payment,
                    status: "Refund Pending",
                    refundTxnId: refundReq.txnId,
                  },
                  reminder: b.reminder ? { ...b.reminder, status: "Skipped" } : null,
                }
              : b
          )
        );
        setTransactions((prev) => [refundReq, ...prev]);
        showToast(`Cancelled! Refund request logged for ${formatINR(refundReq.amount)}.`);
      } else {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status: "Cancelled",
                  payment: { ...b.payment, status: "Cancelled" },
                  reminder: b.reminder ? { ...b.reminder, status: "Skipped" } : null,
                }
              : b
          )
        );
        showToast(`Booking ${target.id} cancelled.`);
      }
    },
    [bookings, showToast]
  );

  const completeBooking = useCallback(
    (id) => {
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: "Completed" } : b))
      );
      showToast("Marked booking as Completed!");
    },
    [showToast]
  );

  const rescheduleBooking = useCallback(
    (id, newDate, newTime) => {
      const remindAt = getOneHourReminderTime(newDate, newTime);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                date: newDate,
                time: newTime,
                reminder: b.email
                  ? {
                      email: b.email,
                      scheduledFor: remindAt ? remindAt.toISOString() : null,
                      status: "Scheduled",
                      sentAt: null,
                      deliveryMode: null,
                    }
                  : null,
              }
            : b
        )
      );
      showToast(`Rescheduled slot to ${newDate} · ${newTime} (1-hr reminder updated)!`);
    },
    [showToast]
  );

  // === Admin Verification Actions ===
  const verifyPaymentTxn = useCallback(
    (txnId) => {
      const target = transactions.find((tx) => tx.txnId === txnId);
      if (!target) return;
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.txnId === txnId
            ? {
                ...tx,
                status: "Paid / Verified",
                verified: true,
                verifiedAt: new Date().toISOString(),
              }
            : tx
        )
      );
      if (target.bookingId) {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === target.bookingId
              ? {
                  ...b,
                  payment: {
                    ...b.payment,
                    status: "Paid / Verified",
                    verified: true,
                    verifiedAt: new Date().toISOString(),
                  },
                }
              : b
          )
        );
      }
      showToast(`Verified payment ${txnId} (${formatINR(target.amount)})!`);
    },
    [transactions, showToast]
  );

  const rejectPaymentTxn = useCallback(
    (txnId) => {
      const target = transactions.find((tx) => tx.txnId === txnId);
      if (!target) return;
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.txnId === txnId
            ? { ...tx, status: "Payment Rejected", verified: false }
            : tx
        )
      );
      if (target.bookingId) {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === target.bookingId
              ? {
                  ...b,
                  payment: {
                    ...b.payment,
                    status: "Payment Rejected",
                    verified: false,
                  },
                }
              : b
          )
        );
      }
      showToast(`Marked ${txnId} as Rejected.`, "error");
    },
    [transactions, showToast]
  );

  const markRefundCompleted = useCallback(
    (txnId) => {
      const target = transactions.find((tx) => tx.txnId === txnId);
      if (!target) return;
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.txnId === txnId
            ? { ...tx, status: "Refund Completed", refundedAt: new Date().toISOString() }
            : tx
        )
      );
      if (target.bookingId) {
        setBookings((prev) =>
          prev.map((b) =>
            b.id === target.bookingId
              ? {
                  ...b,
                  payment: { ...b.payment, status: "Refund Completed" },
                }
              : b
          )
        );
      }
      showToast(`Refund marked completed for ${txnId}!`);
    },
    [transactions, showToast]
  );

  // === Admin Fuel Rates & Station Actions ===
  const updateFuelPrice = useCallback(
    (fuelKey, newPrice) => {
      const num = Number(newPrice);
      if (!Number.isFinite(num) || num <= 0) return;
      setCustomFuelPrices((prev) => ({ ...prev, [fuelKey]: num }));
      showToast(`Updated ${fuelKey} rate to ₹${num.toFixed(2)}.`);
    },
    [showToast]
  );

  const toggleStation24x7 = useCallback(
    (stationId) => {
      const target = allStations.find((s) => s.id === stationId);
      if (!target) return;
      const next = !target.isOpen24x7;
      setStationOverrides((prev) => ({
        ...prev,
        [stationId]: {
          ...(prev[stationId] || {}),
          isOpen24x7: next,
          hours: next ? "24 Hours" : "6:00 AM – 11:00 PM",
        },
      }));
      showToast(`${target.shortName}: ${next ? "24 Hours" : "Day Hours"}`);
    },
    [allStations, showToast]
  );

  const addCustomStation = useCallback(
    (station) => {
      const newId =
        Math.max(33, ...allStations.map((s) => Number(s.id) || 0)) + 1;
      const record = {
        id: newId,
        name: station.name.trim(),
        shortName: station.shortName.trim() || station.name.trim(),
        area: station.area.trim(),
        zone: station.zone || "Central",
        address: station.address.trim(),
        pincode: station.pincode.trim() || "600001",
        provider: station.provider || "Torrent Gas",
        omc: station.omc || "COCO",
        lat: Number(station.lat) || 13.0475,
        lng: Number(station.lng) || 80.2205,
        fuels: station.fuels?.length ? station.fuels : ["CNG", "Petrol"],
        hours: station.isOpen24x7 ? "24 Hours" : "6:00 AM – 11:00 PM",
        isOpen24x7: Boolean(station.isOpen24x7),
        dispensers: Math.max(1, Number(station.dispensers) || 3),
        pressureBar: Number(station.pressureBar) || 205,
        rating: 4.5,
        reviews: 1,
        queue: 1,
        avgWaitMins: 5,
        phone: station.phone?.trim() || "044-0000-0000",
      };
      setCustomStations((prev) => [...prev, record]);
      showToast(`Added station: ${record.shortName}!`);
      return record;
    },
    [allStations, showToast]
  );

  const clearEmailLogs = useCallback(() => {
    setEmailLogs([]);
    showToast("Cleared Email / OTP outbox logs.");
  }, [showToast]);

  const activeBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === "Confirmed").length,
    [bookings]
  );

  const netPaid = useMemo(
    () =>
      transactions
        .filter(
          (tx) =>
            tx.status === "Paid / Verified" ||
            tx.status.startsWith("UTR Submitted")
        )
        .reduce((s, tx) => s + tx.amount, 0),
    [transactions]
  );

  const value = {
    lang,
    setLang,
    theme,
    setTheme,
    toggleTheme,
    t,
    bookings,
    transactions,
    defaultUpiId,
    setDefaultUpiId,
    users,
    vendors,
    currentUser,
    isAdmin,
    adminCreds,
    merchantAccount,
    emailConfig,
    emailLogs,
    outboxOpen,
    setOutboxOpen,
    fuelRates,
    allStations,
    activeBookingsCount,
    netPaid,
    toast,
    showToast,
    requestEmailOtp,
    verifyEmailOtp,
    registerUser,
    loginUserWithPassword,
    loginUserWithEmail,
    logoutUser,
    updateUserProfile,
    loginAdmin,
    logoutAdmin,
    loginUnified,
    adminAddUser,
    adminUpdateUser,
    adminToggleUserStatus,
    adminDeleteUser,
    adminAddVendor,
    adminUpdateVendor,
    adminToggleVendorStatus,
    adminDeleteVendor,
    updateAdminCredentials,
    saveMerchantAccount,
    saveEmailConfig,
    finalizeBooking,
    triggerReminderNow,
    cancelBooking,
    completeBooking,
    rescheduleBooking,
    verifyPaymentTxn,
    rejectPaymentTxn,
    markRefundCompleted,
    updateFuelPrice,
    toggleStation24x7,
    addCustomStation,
    clearEmailLogs,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
