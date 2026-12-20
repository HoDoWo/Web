"use client";

import React, { useState } from "react";

export function HelpForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Tier 1 & 2 Priority Support");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    window.setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
    }, 600);
  };

  if (submitted) {
    return (
      <div className="text-center py-10 space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <span translate="no" className="material-symbols-outlined text-3xl">check_circle</span>
        </div>
        <h2 className="text-2xl font-bold text-on-surface">Support Ticket Dispatched!</h2>
        <p className="text-sm text-on-surface-variant max-w-md mx-auto">
          Thank you for reaching out. Your message has been sent to <strong>hodowoudl@gmail.com</strong>. Our partner success team will respond within 2 hours.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setMessage("");
            setFullName("");
            setEmail("");
          }}
          className="mt-4 px-6 py-2.5 bg-primary text-on-primary rounded-xl font-semibold cursor-pointer"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1 mb-4">
        <h2 className="text-xl font-bold text-on-surface">Submit a Support Request</h2>
        <p className="text-sm text-on-surface-variant">Fill out the form below and our priority support desk will get back to you.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="help-name">
            Full Name
          </label>
          <input
            id="help-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Marcus Vance"
            className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="help-email">
            Corporate Email
          </label>
          <input
            id="help-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="hodowoudl@gmail.com"
            className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="help-topic">
          Support Topic / Tier Inquiry
        </label>
        <select
          id="help-topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full h-12 px-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
        >
          <option value="Tier 1 & 2 Priority Support">Tier 1 &amp; 2 Priority Support</option>
          <option value="API & Inventory Sync">API &amp; Inventory Sync</option>
          <option value="Billing & Commission Payouts">Billing &amp; Commission Payouts</option>
          <option value="General Partner Inquiry">General Partner Inquiry</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-semibold mb-1 text-on-surface" htmlFor="help-message">
          Message / Issue Description
        </label>
        <textarea
          id="help-message"
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your inquiry or technical integration issue..."
          className="w-full p-3 bg-surface-container-low rounded-xl border border-outline-variant/50 text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full h-12 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary-container transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>{isSubmitting ? "Dispatching Ticket..." : "Submit Support Ticket"}</span>
        <span translate="no" className="material-symbols-outlined text-lg">send</span>
      </button>
    </form>
  );
}
