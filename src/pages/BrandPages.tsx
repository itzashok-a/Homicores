import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Gift,
  Layers,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export const AboutPage: React.FC = () => {
  const { siteConfig } = useStore();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14">
      <div className="grid lg:grid-cols-12 gap-10 items-center bg-[#141414] text-white rounded-3xl p-8 sm:p-12">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-[#E5A96E]">
            About {siteConfig.brand.name}
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
            Engineering Healthier Indian Kitchens Without Overpriced Luxury Markups.
          </h1>
          <p className="text-white/75 leading-relaxed">
            Headquartered in Palghar West, Maharashtra, {siteConfig.brand.name} was born from a simple mission:
            bring chef-grade 3-layer Triply Stainless Steel and laser-etched zero-oil Honeycomb
            cookware to everyday Indian homes—eliminating toxic Teflon flaking forever.
          </p>
        </div>
        <div className="lg:col-span-6 rounded-2xl overflow-hidden aspect-video">
          <img
            src="/images/hero-cookware.webp"
            alt={`${siteConfig.brand.name} craftsmanship`}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {[
          {
            icon: Layers,
            title: 'Edge-to-Edge 304 Triply',
            desc: 'Unlike cheap base-cladded steel, our aluminum thermal core runs from base all the way up the sidewalls.',
          },
          {
            icon: ShieldCheck,
            title: '100% Chemical-Free',
            desc: 'Zero PFOA, zero PTFE, zero lead. Cook tadka, curries, and dosas safely at high temperatures.',
          },
          {
            icon: Award,
            title: 'Built to Outlast Decades',
            desc: 'Backed by a 5-year standard warranty and 10-year Super Cuker™ pressure vessel warranty.',
          },
        ].map((c) => (
          <div key={c.title} className="bg-white rounded-3xl border border-black/10 p-7 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF9F6] flex items-center justify-center text-[#B87333]">
              <c.icon className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold">{c.title}</h3>
            <p className="text-sm text-[#5C5B57] leading-relaxed">{c.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const CorporateGiftingPage: React.FC = () => {
  const { products, addInquiry } = useStore();
  const [submitted, setSubmitted] = useState(false);
  const [corpName, setCorpName] = useState('');
  const [corpEmail, setCorpEmail] = useState('');
  const [corpPhone, setCorpPhone] = useState('');
  const [corpQty, setCorpQty] = useState('25');
  const comboProducts = products.filter(
    (p) => p.collection === 'super-combos' || p.collection === 'honeycomb'
  ).slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="bg-[#141414] text-white rounded-3xl p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#B87333]/20 text-[#E5A96E] text-xs font-bold uppercase tracking-widest">
            <Gift className="w-3.5 h-3.5" /> Corporate &amp; Wedding Gifting
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold">
            Thoughtful Gifts Built for Everyday Health.
          </h1>
          <p className="text-sm text-white/75 leading-relaxed max-w-xl">
            From Diwali corporate hampers to wedding trousseau sets, Homicores offers custom
            laser-engraved branding, GST invoicing, and pan-India doorstep dispatch for orders of
            15+ units.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addInquiry({
              type: 'Corporate Gifting',
              name: corpName,
              email: corpEmail,
              phone: corpPhone,
              message: `Corporate bulk gifting inquiry for ${corpQty} units.`,
            });
            setSubmitted(true);
          }}
          className="lg:col-span-5 bg-white text-[#141414] rounded-2xl p-6 space-y-3"
        >
          {submitted ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="font-extrabold text-lg">Bulk Inquiry Received!</h3>
              <p className="text-xs text-[#5C5B57]">
                Our Palghar gifting desk will share a custom quote within 4 business hours.
              </p>
            </div>
          ) : (
            <>
              <h3 className="font-extrabold text-base">Request Bulk Quote</h3>
              <input
                type="text"
                required
                value={corpName}
                onChange={(e) => setCorpName(e.target.value)}
                placeholder="Company / Your Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-xs"
              />
              <input
                type="email"
                required
                value={corpEmail}
                onChange={(e) => setCorpEmail(e.target.value)}
                placeholder="Work Email"
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  required
                  value={corpPhone}
                  onChange={(e) => setCorpPhone(e.target.value)}
                  placeholder="Phone Number"
                  className="px-3.5 py-2.5 rounded-xl border border-black/15 text-xs"
                />
                <input
                  type="number"
                  min={10}
                  value={corpQty}
                  onChange={(e) => setCorpQty(e.target.value)}
                  placeholder="Quantity"
                  className="px-3.5 py-2.5 rounded-xl border border-black/15 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#141414] hover:bg-[#B87333] text-white text-xs font-bold uppercase tracking-wider transition"
              >
                Get Corporate Pricing
              </button>
            </>
          )}
        </form>
      </div>

      <div>
        <h2 className="text-2xl font-extrabold mb-6">Recommended Gifting Sets</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {comboProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </div>
  );
};

export const ContactAndWarrantyPage: React.FC<{ mode?: 'contact' | 'warranty' }> = ({
  mode = 'contact',
}) => {
  const { addInquiry, siteConfig } = useStore();
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#B87333]">
            {mode === 'warranty' ? '5–10 Year Guarantee' : 'Customer Care'}
          </p>
          <h1 className="text-3xl font-extrabold mt-1">
            {mode === 'warranty' ? 'Warranty Registration & Claim' : 'We Are Here to Help'}
          </h1>
          <p className="text-sm text-[#5C5B57] mt-2">
            Reach our Palghar support desk for order help, cookware care advice, or warranty
            assistance.
          </p>
        </div>

        <div className="space-y-4 bg-white rounded-3xl border border-black/10 p-6 text-sm">
          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-[#B87333] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Phone &amp; Order Support</p>
              <p className="text-[#5C5B57]">{siteConfig.brand.supportPhone}</p>
              <p className="text-xs text-[#5C5B57]">{siteConfig.brand.hours}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#B87333] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Email Support</p>
              <p className="text-[#5C5B57]">{siteConfig.brand.email}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#B87333] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Registered Office</p>
              <p className="text-[#5C5B57]">{siteConfig.brand.address}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 bg-white rounded-3xl border border-black/10 p-6 sm:p-8">
        {ticketId !== null ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-11 h-11 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-extrabold">
              {mode === 'warranty' ? 'Warranty Request Logged' : 'Message Sent Successfully'}
            </h2>
            <p className="text-sm text-[#5C5B57]">
              Ticket #{ticketId} created. Our team will respond within 24 hours.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const id = addInquiry({
                type: mode === 'warranty' ? 'Warranty' : 'Contact',
                name,
                email,
                phone,
                orderId: orderId.trim() || undefined,
                message,
              });
              setTicketId(id);
            }}
            className="space-y-4"
          >
            <h2 className="text-xl font-extrabold">
              {mode === 'warranty' ? 'Register / Claim Your Warranty' : 'Send Us a Message'}
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name *"
                className="px-4 py-3 rounded-xl border border-black/15 text-sm"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address *"
                className="px-4 py-3 rounded-xl border border-black/15 text-sm"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number *"
                className="px-4 py-3 rounded-xl border border-black/15 text-sm"
              />
              <input
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="Order ID (optional)"
                className="px-4 py-3 rounded-xl border border-black/15 text-sm"
              />
            </div>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                mode === 'warranty'
                  ? 'Describe product name, size, and issue...'
                  : 'How can our kitchen specialists help you?'
              }
              className="w-full px-4 py-3 rounded-xl border border-black/15 text-sm"
            />
            <button
              type="submit"
              className="px-8 py-3.5 rounded-xl bg-[#141414] hover:bg-[#B87333] text-white text-xs font-bold uppercase tracking-wider transition"
            >
              {mode === 'warranty' ? 'Submit Warranty Form' : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const PolicyPage: React.FC = () => {
  const { type = 'shipping' } = useParams();
  const { siteConfig } = useStore();

  const policies: Record<string, { title: string; sections: Array<[string, string]> }> = {
    shipping: {
      title: 'Shipping & Delivery Policy',
      sections: [
        [
          'Dispatch Timeline',
          'All confirmed orders are dispatched within 24 working hours from our Palghar West, Maharashtra warehouse via BlueDart, Delhivery, or Xpressbees.',
        ],
        [
          'Free Shipping',
          'Shipping is completely FREE across India on all orders ₹1,499 and above. Orders below ₹1,499 carry a flat ₹99 delivery fee.',
        ],
        [
          'Delivery Window',
          'Metro cities deliver in 2–4 business days; rest of India in 4–6 business days.',
        ],
      ],
    },
    returns: {
      title: 'Return, Replacement & Refund Policy',
      sections: [
        [
          '30-Day Easy Returns',
          'Unused products in original packaging can be returned within 30 days of delivery.',
        ],
        [
          'Transit Damage',
          'In the rare case of transit denting or glass lid breakage, share a photo within 48 hours of delivery for an instant free replacement.',
        ],
        [
          'Refund Speed',
          'Prepaid refunds process back to your original UPI/card source within 5–7 business days of pickup.',
        ],
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      sections: [
        [
          'Data Usage',
          `${siteConfig.brand.legalName} uses your contact and shipping information solely to fulfill orders, warranty registrations, and requested support updates.`,
        ],
        [
          'Security',
          'We never store raw card CVV or UPI PIN credentials. Payments are processed via PCI-DSS compliant gateways.',
        ],
      ],
    },
    terms: {
      title: 'Terms of Use',
      sections: [
        [
          'Warranty Eligibility',
          'Homicores 5-year and 10-year warranties cover domestic household cooking use against manufacturing defects, delamination, and rivet failure.',
        ],
        [
          'Governing Law',
          'All transactions are governed by Indian law under Palghar, Maharashtra jurisdiction.',
        ],
      ],
    },
  };

  const doc = policies[type] || policies.shipping;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <Link to="/" className="text-xs font-bold text-[#B87333] hover:underline">
        ← Back to {siteConfig.brand.name} Store
      </Link>
      <h1 className="text-3xl font-extrabold">{doc.title}</h1>
      <div className="bg-white rounded-3xl border border-black/10 p-6 sm:p-8 space-y-6">
        {doc.sections.map(([heading, body]) => (
          <div key={heading} className="space-y-1.5">
            <h2 className="font-bold text-base">{heading}</h2>
            <p className="text-sm text-[#5C5B57] leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
