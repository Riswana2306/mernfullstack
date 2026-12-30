import React, { useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { CHENNAI_CENTER, PROMO_CODES } from "./data/stations";
import {
  getTodayISO,
  haversineKm,
  normalizeVehicle,
  validateEmail,
  validatePhone,
  validateVehicleNumber,
} from "./utils/helpers";
import { createPayAtStationRecord } from "./services/paymentService";
import { useApp } from "./context/AppContext";
import Navbar from "./components/Navbar";
import HeroBanner from "./components/HeroBanner";
import StationExplorer from "./components/StationExplorer";
import BookingPanel from "./components/BookingPanel";
import GPayModal from "./components/GPayModal";
import ReceiptModal from "./components/ReceiptModal";
import BookingsTab from "./components/BookingsTab";
import OutboxModal from "./components/OutboxModal";
import HistoryPage from "./pages/HistoryPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import AdminPage from "./pages/AdminPage";
import UserProfilePage from "./pages/UserProfilePage";

export default function App() {
  const {
    lang,
    t,
    allStations,
    fuelRates,
    bookings,
    defaultUpiId,
    currentUser,
    isAdmin,
    activeBookingsCount,
    toast,
    showToast,
    finalizeBooking,
    cancelBooking,
    completeBooking,
    rescheduleBooking,
  } = useApp();

  const navigate = useNavigate();

  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [zoneFilter, setZoneFilter] = useState("All");
  const [providerFilter, setProviderFilter] = useState("All");
  const [only24x7, setOnly24x7] = useState(false);
  const [sortBy, setSortBy] = useState("distance");

  // Booking form state
  const [selectedStationId, setSelectedStationId] = useState(null);
  const [fuel, setFuel] = useState("CNG");
  const [vehicleTypeId, setVehicleTypeId] = useState("");
  const [amountMode, setAmountMode] = useState("qty");
  const [quantity, setQuantity] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [driverName, setDriverName] = useState(null);
  const [email, setEmail] = useState(null);
  const [emailVerifiedOverride, setEmailVerifiedOverride] = useState(null);
  const [phone, setPhone] = useState(null);
  const [sameGpayPhone, setSameGpayPhone] = useState(true);
  const [gpayPhone, setGpayPhone] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState(null);
  const [date, setDate] = useState(getTodayISO());
  const [time, setTime] = useState("");
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState("");
  const [formError, setFormError] = useState("");

  // Derived defaults from logged-in user profile (no cascading effect setState!)
  const resolvedDriverName = driverName ?? currentUser?.name ?? "";
  const resolvedEmail = email ?? currentUser?.email ?? "";
  const resolvedEmailVerified =
    emailVerifiedOverride ??
    Boolean(
      currentUser?.emailVerified &&
        resolvedEmail.trim().toLowerCase() === (currentUser?.email || "").toLowerCase()
    );
  const resolvedPhone = phone ?? currentUser?.phone ?? "";
  const resolvedVehicleNumber = vehicleNumber ?? currentUser?.vehicleNumber ?? "";

  // Modals
  const [gpayOpen, setGpayOpen] = useState(false);
  const [pendingBooking, setPendingBooking] = useState(null);
  const [receiptBooking, setReceiptBooking] = useState(null);

  // Compute distances & filter/sort stations across Chennai
  const enrichedStations = useMemo(() => {
    const ref = userLocation || CHENNAI_CENTER;
    return allStations.map((s) => ({
      ...s,
      distanceKm: haversineKm(ref.lat, ref.lng, s.lat, s.lng),
    }));
  }, [allStations, userLocation]);

  const filteredStations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrichedStations.filter((s) => {
      if (zoneFilter !== "All" && s.zone !== zoneFilter) return false;
      if (providerFilter !== "All" && s.provider !== providerFilter) return false;
      if (only24x7 && !s.isOpen24x7) return false;
      if (q) {
        const hay = `${s.name} ${s.shortName} ${s.area} ${s.address} ${s.pincode} ${s.provider} ${s.zone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === "wait") return a.avgWaitMins - b.avgWaitMins;
      if (sortBy === "rating") return b.rating - a.rating;
      return a.distanceKm - b.distanceKm;
    });
  }, [enrichedStations, search, zoneFilter, providerFilter, only24x7, sortBy]);

  const selectedStation = useMemo(
    () =>
      selectedStationId
        ? enrichedStations.find((s) => s.id === selectedStationId) || null
        : null,
    [enrichedStations, selectedStationId]
  );

  const open24x7Count = allStations.filter((s) => s.isOpen24x7).length;

  function handleFindNearest() {
    setLocating(true);
    setLocationStatus("");
    if (!navigator.geolocation) {
      setUserLocation({ ...CHENNAI_CENTER, label: "Chennai Central (Fallback)" });
      setLocationStatus(t.locationFallback);
      setSortBy("distance");
      setLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "Current GPS Location",
        });
        setLocationStatus(t.locationFound);
        setSortBy("distance");
        navigate("/");
        setLocating(false);
        showToast(`Sorted all ${allStations.length} Chennai stations by distance!`);
      },
      () => {
        setUserLocation({ ...CHENNAI_CENTER, label: "Chennai Central (Fallback)" });
        setLocationStatus(t.locationFallback);
        setSortBy("distance");
        setLocating(false);
        showToast("Location blocked — sorted from Chennai Central.", "error");
      },
      { timeout: 6000 }
    );
  }

  function handleSelectFuel(nextFuel) {
    setFuel(nextFuel);
    setFormError("");
    if (selectedStation && !selectedStation.fuels.includes(nextFuel)) {
      setSelectedStationId(null);
      setTime("");
      showToast(
        `${selectedStation.shortName} doesn't dispense ${nextFuel} — please select another station.`,
        "error"
      );
    }
  }

  function handleChangeVehicleType(vObj) {
    setVehicleTypeId(vObj.id);
    const rate = fuelRates[fuel] || fuelRates.CNG;
    const qty = fuel === "CNG" ? vObj.cngTankKg : Math.min(rate.maxQty, vObj.petrolTankL);
    setQuantity(String(qty));
    setBudgetAmount(String(Math.round(qty * rate.price)));
  }

  function handleToggleAddon(addonId) {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  }

  function handleApplyPromo(code, currentFuelCost) {
    const clean = (code || "").trim().toUpperCase();
    if (!clean) {
      setAppliedPromoCode("");
      return;
    }
    const found = PROMO_CODES.find((p) => p.code === clean);
    if (!found) {
      showToast(`Invalid promo code "${clean}". Try CNG20, CHENNAI50 or FIRSTFILL.`, "error");
      return;
    }
    if ((currentFuelCost || 0) < found.minAmount) {
      showToast(`${found.code} requires at least ₹${found.minAmount} fuel amount first.`, "error");
      return;
    }
    setAppliedPromoCode(found.code);
    showToast(`Promo ${found.code} applied!`);
  }

  function handleClearPromo() {
    setAppliedPromoCode("");
    setPromoInput("");
  }

  function validateAndBuildDraft(bill, vehicleObj) {
    setFormError("");
    if (!selectedStation) {
      setFormError("Please select a Chennai CNG station from the map or list.");
      return null;
    }
    if (bill.quantity <= 0 || bill.fuelCost <= 0) {
      setFormError("Please enter your fuel quantity or ₹ amount first.");
      return null;
    }
    if (!resolvedDriverName.trim() || resolvedDriverName.trim().length < 2) {
      setFormError("Please enter the driver's name.");
      return null;
    }
    if (!validatePhone(resolvedPhone)) {
      setFormError("Please enter a valid 10-digit driver mobile number.");
      return null;
    }
    if (!validateEmail(resolvedEmail)) {
      setFormError("Please enter a valid email address for booking OTP & 1-hour slot reminder.");
      return null;
    }
    if (!resolvedEmailVerified) {
      setFormError("Please verify your email address with OTP (click 'Send OTP') before booking.");
      return null;
    }
    const resolvedGpayPhone = (sameGpayPhone ? resolvedPhone : gpayPhone).trim();
    if (!validatePhone(resolvedGpayPhone)) {
      setFormError("Please enter a valid 10-digit GPay registered mobile number.");
      return null;
    }
    if (!validateVehicleNumber(resolvedVehicleNumber)) {
      setFormError("Enter a valid vehicle number (example: TN 01 AB 1234).");
      return null;
    }
    if (!date || date < getTodayISO()) {
      setFormError("Please choose today or a future date.");
      return null;
    }
    if (!time) {
      setFormError("Please select an appointment time slot.");
      return null;
    }

    const normalizedVeh = normalizeVehicle(resolvedVehicleNumber);
    const dup = bookings.some(
      (b) =>
        b.stationId === selectedStation.id &&
        b.date === date &&
        b.time === time &&
        normalizeVehicle(b.vehicle) === normalizedVeh &&
        b.status === "Confirmed"
    );
    if (dup) {
      setFormError("This vehicle already has a confirmed slot at this station & time.");
      return null;
    }

    const rnd = Math.floor(1000 + Math.random() * 9000);
    return {
      id: `QFC${Date.now().toString().slice(-6)}${rnd}`,
      stationId: selectedStation.id,
      stationName: selectedStation.name,
      stationShort: selectedStation.shortName,
      fuel,
      unit: bill.unit,
      quantity: bill.quantity,
      vehicleType: vehicleObj?.label || "Custom",
      driverName: resolvedDriverName.trim(),
      email: resolvedEmail.trim().toLowerCase(),
      phone: resolvedPhone.trim(),
      gpayPhone: resolvedGpayPhone,
      vehicle: normalizedVeh,
      date,
      time,
      addons: [...selectedAddons],
      bill,
      createdAt: new Date().toISOString(),
      status: "Confirmed",
    };
  }

  function handleProceedGPay(bill, vehicleObj) {
    const draft = validateAndBuildDraft(bill, vehicleObj);
    if (!draft) return;
    setPendingBooking(draft);
    setGpayOpen(true);
  }

  async function handlePayAtStationDirect(bill, vehicleObj) {
    const draft = validateAndBuildDraft(bill, vehicleObj);
    if (!draft) return;
    const payment = createPayAtStationRecord({
      amount: draft.bill.total,
      gpayPhone: draft.gpayPhone,
      vehicle: draft.vehicle,
    });
    const confirmed = await finalizeBooking(draft, payment);
    setReceiptBooking(confirmed);
    setTime("");
    setFormError("");
  }

  async function handlePaymentComplete(payment) {
    const confirmed = await finalizeBooking(pendingBooking, payment);
    setGpayOpen(false);
    setPendingBooking(null);
    setReceiptBooking(confirmed);
    setTime("");
    setFormError("");
  }

  const bookingPanelNode = (
    <BookingPanel
      stations={enrichedStations}
      selectedStation={selectedStation}
      onSelectStation={(id) => {
        setSelectedStationId(id);
        setTime("");
      }}
      fuel={fuel}
      onChangeFuel={handleSelectFuel}
      vehicleTypeId={vehicleTypeId}
      onChangeVehicleType={handleChangeVehicleType}
      amountMode={amountMode}
      setAmountMode={setAmountMode}
      quantity={quantity}
      setQuantity={setQuantity}
      budgetAmount={budgetAmount}
      setBudgetAmount={setBudgetAmount}
      driverName={resolvedDriverName}
      setDriverName={setDriverName}
      email={resolvedEmail}
      setEmail={setEmail}
      emailVerified={resolvedEmailVerified}
      setEmailVerified={setEmailVerifiedOverride}
      phone={resolvedPhone}
      setPhone={setPhone}
      sameGpayPhone={sameGpayPhone}
      setSameGpayPhone={setSameGpayPhone}
      gpayPhone={gpayPhone}
      setGpayPhone={setGpayPhone}
      vehicleNumber={resolvedVehicleNumber}
      setVehicleNumber={setVehicleNumber}
      date={date}
      setDate={setDate}
      time={time}
      setTime={setTime}
      selectedAddons={selectedAddons}
      onToggleAddon={handleToggleAddon}
      promoInput={promoInput}
      setPromoInput={setPromoInput}
      appliedPromoCode={appliedPromoCode}
      onApplyPromo={handleApplyPromo}
      onClearPromo={handleClearPromo}
      formError={formError}
      bookings={bookings}
      onProceedGPay={handleProceedGPay}
      onPayAtStation={handlePayAtStationDirect}
      t={t}
      lang={lang}
    />
  );

  const stepperNode = (
    <div className="stepper no-print">
      <div className={`step-item ${selectedStation ? "active" : ""}`}>
        <span className="step-dot" />
        <span>{t.step1}</span>
      </div>
      <div
        className={`step-item ${
          (amountMode === "qty" ? Number(quantity) : Number(budgetAmount)) > 0
            ? "active"
            : ""
        }`}
      >
        <span className="step-dot" />
        <span>{t.step2}</span>
      </div>
      <div className={`step-item ${time && resolvedEmailVerified ? "active" : ""}`}>
        <span className="step-dot" />
        <span>{t.step3}</span>
      </div>
      <div className={`step-item ${gpayOpen ? "active" : ""}`}>
        <span className="step-dot" />
        <span>{t.step4}</span>
      </div>
    </div>
  );

  return (
    <div className="app-shell">
      <Navbar />

      <main className="main-content">
        <div className="container">
          <Routes>
            <Route
              path="/"
              element={
                currentUser || isAdmin ? (
                  <>
                    <HeroBanner
                      stationCount={allStations.length}
                      open24x7Count={open24x7Count}
                      activeBookingsCount={activeBookingsCount}
                      locating={locating}
                      locationStatus={locationStatus}
                      onFindNearest={handleFindNearest}
                      onJumpToBook={() => {
                        navigate("/book");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      t={t}
                    />
                    {stepperNode}
                    <div className="workspace-grid">
                      <StationExplorer
                        allStations={enrichedStations}
                        stations={filteredStations}
                        selectedStationId={selectedStationId}
                        onSelectStation={(id) => {
                          setSelectedStationId(id);
                          setTime("");
                        }}
                        onBookStation={(id) => {
                          setSelectedStationId(id);
                          setTime("");
                          if (window.innerWidth <= 1024) navigate("/book");
                          else showToast("Station selected — enter qty / ₹ & verify Email OTP →");
                        }}
                        search={search}
                        setSearch={setSearch}
                        zoneFilter={zoneFilter}
                        setZoneFilter={setZoneFilter}
                        providerFilter={providerFilter}
                        setProviderFilter={setProviderFilter}
                        only24x7={only24x7}
                        setOnly24x7={setOnly24x7}
                        sortBy={sortBy}
                        setSortBy={setSortBy}
                        userLocation={userLocation}
                        t={t}
                      />
                      {bookingPanelNode}
                    </div>
                  </>
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            <Route
              path="/book"
              element={
                currentUser || isAdmin ? (
                  <>
                    {stepperNode}
                    <div style={{ maxWidth: 700, margin: "0 auto" }}>
                      {bookingPanelNode}
                    </div>
                  </>
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            <Route
              path="/bookings"
              element={
                currentUser || isAdmin ? (
                  <BookingsTab
                    bookings={bookings}
                    stations={enrichedStations}
                    onViewPass={(b) => setReceiptBooking(b)}
                    onCancelBooking={cancelBooking}
                    onCompleteBooking={completeBooking}
                    onRescheduleBooking={rescheduleBooking}
                    t={t}
                  />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            <Route
              path="/history"
              element={
                currentUser || isAdmin ? (
                  <HistoryPage onViewPass={(b) => setReceiptBooking(b)} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route path="/wallet" element={<Navigate to="/history" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/profile"
              element={
                currentUser ? (
                  <UserProfilePage onViewPass={(b) => setReceiptBooking(b)} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route
              path="/admin"
              element={isAdmin ? <AdminPage /> : <Navigate to="/login" replace />}
            />
            <Route
              path="*"
              element={<Navigate to={currentUser || isAdmin ? "/" : "/login"} replace />}
            />
          </Routes>
        </div>
      </main>

      <footer className="footer no-print">
        <div className="container">
          <p>
            <strong>QuickFuel Chennai</strong> © 2026 · All-Chennai CNG Finder ({allStations.length}{" "}
            Stations) · Linked UPI QR, Email OTP &amp; 1-Hr Slot Reminders
          </p>
          <p style={{ color: "#94a3b8", fontSize: 11.5 }}>{t.demoNotice}</p>
        </div>
      </footer>

      <GPayModal
        open={gpayOpen}
        onClose={() => setGpayOpen(false)}
        pendingBooking={pendingBooking}
        defaultUpiId={defaultUpiId}
        onPaymentSuccess={handlePaymentComplete}
      />

      <ReceiptModal
        booking={receiptBooking}
        station={
          receiptBooking
            ? enrichedStations.find((s) => s.id === receiptBooking.stationId)
            : null
        }
        onClose={() => setReceiptBooking(null)}
      />

      <OutboxModal />

      {toast && (
        <div className={`toast no-print ${toast.type === "error" ? "error" : ""}`}>
          {toast.type === "error" ? (
            <AlertCircle size={18} color="#f87171" />
          ) : (
            <CheckCircle2 size={18} color="#34d399" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
