import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import adminInvoiceService from '../services/adminInvoiceService';
import adminAccountingService from '../services/adminAccountingService';
import {
  Plus,
  Trash2,
  Search,
  User,
  ShoppingBag,
  CreditCard,
  Save,
  CheckCircle,
  AlertCircle,
  Truck,
  DollarSign,
  Package,
  Layers
} from 'lucide-react';

const createEmptyItemRow = () => ({
  rowId: 'row_' + Math.random().toString(36).substr(2, 9),
  itemType: 'inventory', // 'inventory' or 'custom'
  productId: null,
  variantId: null,
  title: '',
  sku: '',
  size: '',
  color: '',
  image: '',
  stock: 0,
  unitPrice: 0,
  originalPrice: 0,
  purchaseCost: null,
  quantity: 1,
  itemDiscount: 0,
  variants: [],
  selectedVariantId: '',
  searchQuery: '',
  showDropdown: false,
  description: ''
});

export default function AdminInvoiceCreate() {
  const navigate = useNavigate();

  // Channel & Metadata
  const [salesChannel, setSalesChannel] = useState('facebook');
  const [externalReference, setExternalReference] = useState('');
  const [fulfillmentMethod, setFulfillmentMethod] = useState('courier');
  const [orderStatus, setOrderStatus] = useState('confirmed');
  const [internalNotes, setInternalNotes] = useState('');

  // Customer State
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerSuggestions, setCustomerSuggestions] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerType, setCustomerType] = useState('regular');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryZoneName, setDeliveryZoneName] = useState('Inside Dhaka');
  const [deliveryCharge, setDeliveryCharge] = useState(100);

  // Multi-Product Spreadsheet Rows
  const [items, setItems] = useState([createEmptyItemRow()]);
  const [productSearchResults, setProductSearchResults] = useState({});
  const activeSearchInputRef = useRef(null);

  // Discount & Other Charges
  const [discountType, setDiscountType] = useState('fixed');
  const [discountValue, setDiscountValue] = useState(0);
  const [otherCharges, setOtherCharges] = useState(0);

  // Initial Payment
  const [recordInitialPayment, setRecordInitialPayment] = useState(false);
  const [initialPayAmount, setInitialPayAmount] = useState('');
  const [initialPayMethod, setInitialPayMethod] = useState('bkash');
  const [initialPayAccountId, setInitialPayAccountId] = useState('');
  const [accounts, setAccounts] = useState([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    adminAccountingService.getFinancialAccounts().then((res) => {
      if (res.success) {
        setAccounts(res.data.filter((a) => a.type !== 'courier_receivable'));
        const defaultAcc = res.data.find((a) => a.isDefault) || res.data[0];
        if (defaultAcc) setInitialPayAccountId(defaultAcc._id);
      }
    });
  }, []);

  // Customer search
  useEffect(() => {
    if (customerSearch.trim().length >= 2) {
      const timer = setTimeout(async () => {
        try {
          const res = await adminInvoiceService.searchCustomers(customerSearch);
          if (res.success) setCustomerSuggestions(res.data);
        } catch (e) {}
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setCustomerSuggestions([]);
    }
  }, [customerSearch]);

  const selectCustomer = (c) => {
    setCustomerName(c.name);
    setCustomerPhone(c.phone);
    setCustomerEmail(c.email || '');
    setCustomerType(c.customerType || 'regular');
    setDeliveryAddress(c.address || '');
    setCustomerSuggestions([]);
    setCustomerSearch('');
  };

  // Row Management
  const handleAddRow = () => {
    const newRow = createEmptyItemRow();
    setItems((prev) => [...prev, newRow]);
    setTimeout(() => {
      if (activeSearchInputRef.current) {
        activeSearchInputRef.current.focus();
      }
    }, 50);
  };

  const handleAddCustomRow = () => {
    const newRow = {
      ...createEmptyItemRow(),
      itemType: 'custom',
      customName: ''
    };
    setItems((prev) => [...prev, newRow]);
  };

  const handleRemoveRow = (idx) => {
    if (items.length <= 1) {
      setItems([createEmptyItemRow()]);
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  // Inline Product Search per row
  const handleProductSearchChange = async (idx, query) => {
    const updated = [...items];
    updated[idx].searchQuery = query;
    updated[idx].showDropdown = true;
    setItems(updated);

    if (query.trim().length >= 1) {
      try {
        const res = await adminInvoiceService.searchProducts(query);
        if (res.success) {
          setProductSearchResults((prev) => ({
            ...prev,
            [updated[idx].rowId]: res.data
          }));
        }
      } catch (err) {}
    } else {
      setProductSearchResults((prev) => ({
        ...prev,
        [updated[idx].rowId]: []
      }));
    }
  };

  const handleSelectProduct = (idx, prod) => {
    const updated = [...items];
    const row = updated[idx];
    const defaultVar = prod.variants && prod.variants.length > 0 ? prod.variants[0] : null;
    const unitPriceBDT = defaultVar && defaultVar.priceOverride ? defaultVar.priceOverride / 100 : prod.regularPrice / 100;
    const purchaseCostBDT = prod.purchaseCost ? prod.purchaseCost / 100 : null;

    row.productId = prod.id;
    row.variantId = defaultVar ? defaultVar.id : null;
    row.selectedVariantId = defaultVar ? defaultVar.id : '';
    row.title = prod.name;
    row.sku = defaultVar ? defaultVar.sku : prod.sku;
    row.size = defaultVar ? defaultVar.size : '';
    row.color = defaultVar ? defaultVar.color : '';
    row.image = prod.image || '';
    row.stock = defaultVar ? defaultVar.stock : prod.stock;
    row.unitPrice = unitPriceBDT;
    row.originalPrice = unitPriceBDT;
    row.purchaseCost = purchaseCostBDT;
    row.quantity = 1;
    row.itemDiscount = 0;
    row.variants = prod.variants || [];
    row.searchQuery = prod.name;
    row.showDropdown = false;
    row.itemType = 'inventory';

    setItems(updated);
  };

  const handleVariantChange = (idx, variantId) => {
    const updated = [...items];
    const row = updated[idx];
    const v = row.variants.find((item) => item.id === variantId);
    if (v) {
      row.variantId = v.id;
      row.selectedVariantId = v.id;
      row.sku = v.sku;
      row.size = v.size || '';
      row.color = v.color || '';
      row.stock = v.stock;
      if (v.priceOverride) {
        row.unitPrice = v.priceOverride / 100;
        row.originalPrice = v.priceOverride / 100;
      }
    }
    setItems(updated);
  };

  const handleRowFieldChange = (idx, field, value) => {
    const updated = [...items];
    updated[idx][field] = value;
    setItems(updated);
  };

  // Calculations
  const calculatedItems = items.map((it) => {
    const qty = Math.max(0, Number(it.quantity) || 0);
    const unitPrice = Math.max(0, Number(it.unitPrice) || 0);
    const lineDiscount = Math.max(0, Number(it.itemDiscount) || 0);
    const lineSubtotal = qty * unitPrice;
    const lineTotal = Math.max(0, lineSubtotal - lineDiscount);
    return {
      ...it,
      lineSubtotal,
      lineTotal
    };
  });

  const validItems = calculatedItems.filter((i) => i.title.trim().length > 0 && i.quantity > 0);
  const totalQuantity = validItems.reduce((sum, it) => sum + Number(it.quantity), 0);
  const invoiceSubtotal = calculatedItems.reduce((sum, it) => sum + (it.lineTotal || 0), 0);

  let overallDiscountBDT = 0;
  if (discountType === 'percentage') {
    overallDiscountBDT = Math.round((invoiceSubtotal * Math.min(100, Number(discountValue || 0))) / 100);
  } else {
    overallDiscountBDT = Math.min(invoiceSubtotal, Number(discountValue || 0));
  }

  const netSales = Math.max(0, invoiceSubtotal - overallDiscountBDT);
  const totalDeliveryBDT = fulfillmentMethod === 'local_pickup' ? 0 : Number(deliveryCharge || 0);
  const grandTotal = netSales + totalDeliveryBDT + Number(otherCharges || 0);
  const paidBDT = recordInitialPayment ? Number(initialPayAmount || 0) : 0;
  const outstandingBDT = Math.max(0, grandTotal - paidBDT);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName || !customerPhone) {
      alert('Please enter customer name and phone number.');
      return;
    }
    if (validItems.length === 0) {
      alert('Please add at least one product to the invoice.');
      return;
    }

    // Check stock availability
    for (const it of validItems) {
      if (it.itemType === 'inventory' && it.stock !== undefined && orderStatus !== 'draft') {
        if (Number(it.quantity) > Number(it.stock)) {
          alert(`Insufficient stock: "${it.title}" (${it.sku}) has ${it.stock} items available, but ${it.quantity} were requested.`);
          return;
        }
      }
    }

    setSaving(true);
    setError(null);

    try {
      const payload = {
        salesChannel,
        externalReference,
        fulfillmentMethod,
        orderStatus,
        internalNotes,
        customerName,
        customerPhone,
        customerEmail,
        customerType,
        deliveryAddress: { fullAddress: deliveryAddress },
        deliveryZone: { name: deliveryZoneName, charge: Math.round(totalDeliveryBDT * 100) },
        items: validItems.map((i) => ({
          productId: i.itemType === 'inventory' ? i.productId : null,
          variantId: i.itemType === 'inventory' ? i.variantId : null,
          title: i.title,
          sku: i.sku || (i.itemType === 'custom' ? 'CUST-' + Math.floor(1000 + Math.random() * 9000) : 'PROD'),
          size: i.size || '',
          color: i.color || '',
          unitPrice: Math.round(Number(i.unitPrice) * 100),
          originalPrice: i.originalPrice ? Math.round(Number(i.originalPrice) * 100) : Math.round(Number(i.unitPrice) * 100),
          purchaseCost: i.purchaseCost !== null && i.purchaseCost !== '' ? Math.round(Number(i.purchaseCost) * 100) : null,
          quantity: Number(i.quantity),
          itemDiscount: Math.round(Number(i.itemDiscount || 0) * 100),
          isCustomItem: i.itemType === 'custom',
          description: i.description || ''
        })),
        discountType,
        discountValue: discountType === 'percentage' ? Number(discountValue) : Math.round(Number(discountValue) * 100),
        deliveryCharge: Math.round(totalDeliveryBDT * 100),
        otherCharges: Math.round(Number(otherCharges || 0) * 100),
        initialPayment: recordInitialPayment && Number(initialPayAmount) > 0 ? {
          amount: Math.round(Number(initialPayAmount) * 100),
          paymentMethod: initialPayMethod,
          receivingAccountId: initialPayAccountId
        } : null
      };

      const res = await adminInvoiceService.createInvoice(payload);
      if (res.success) {
        alert('Invoice created and recorded successfully!');
        navigate('/admin/invoices');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-invoice-workspace">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: '#1F2937' }}>
            Create New Invoice
          </h1>
          <p className="text-secondary small mb-0">
            Record a sale from Facebook, Instagram, WhatsApp, phone or your physical shop
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger py-2 mb-4 rounded" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="row g-4">
          {/* Main Form: Steps 1, 2, 3 */}
          <div className="col-12 col-xl-8 col-lg-7">
            {/* Step 1: Sales Source */}
            <div className="bb-admin-card p-4 mb-4">
              <h2 className="h6 fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: '#2563EB' }}>
                <span className="bb-step-badge bb-step-blue">1</span>
                <span>Sales Information & Delivery</span>
              </h2>

              <div className="row g-3">
                <div className="col-12 col-md-4">
                  <label className="form-label small">Sales Channel</label>
                  <select
                    className="form-select"
                    value={salesChannel}
                    onChange={(e) => setSalesChannel(e.target.value)}
                  >
                    <option value="facebook">Facebook (Page / Messenger)</option>
                    <option value="instagram">Instagram</option>
                    <option value="whatsapp">WhatsApp Order</option>
                    <option value="physical_shop">Physical Shop / Counter</option>
                    <option value="direct_customer">Direct / Phone Customer</option>
                    <option value="tiktok">TikTok</option>
                    <option value="threads">Threads</option>
                    <option value="other">Other Channel</option>
                  </select>
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label small">Delivery Method</label>
                  <select
                    className="form-select"
                    value={fulfillmentMethod}
                    onChange={(e) => setFulfillmentMethod(e.target.value)}
                  >
                    <option value="courier">Courier Delivery</option>
                    <option value="local_pickup">Local Pickup / Walk-in Handover</option>
                  </select>
                </div>

                <div className="col-12 col-md-4">
                  <label className="form-label small">External Reference (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={externalReference}
                    onChange={(e) => setExternalReference(e.target.value)}
                    placeholder="e.g. FB-Chat-9021"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Customer Information */}
            <div className="bb-admin-card p-4 mb-4">
              <h2 className="h6 fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: '#0F766E' }}>
                <span className="bb-step-badge bb-step-teal">2</span>
                <span>Customer Information</span>
              </h2>

              {/* Customer search */}
              <div className="mb-3 position-relative">
                <label className="form-label small">Find Existing Customer (Phone / Name)</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-secondary">
                    <Search size={16} />
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search by 017... mobile number or name"
                  />
                </div>
                {customerSuggestions.length > 0 && (
                  <div
                    className="list-group position-absolute w-100 mt-1 shadow-lg border rounded bg-white"
                    style={{ zIndex: 1050, maxHeight: '200px', overflowY: 'auto' }}
                  >
                    {customerSuggestions.map((c, i) => (
                      <button
                        key={i}
                        type="button"
                        className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                        onClick={() => selectCustomer(c)}
                      >
                        <div>
                          <strong>{c.name}</strong> • {c.phone}
                        </div>
                        <span className="badge bg-light text-secondary border">{c.customerType}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="form-label small">Customer Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer full name"
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small">Phone Number *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small">Email Address (Optional)</label>
                  <input
                    type="email"
                    className="form-control"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="customer@domain.com"
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label small">Customer Category</label>
                  <select
                    className="form-select"
                    value={customerType}
                    onChange={(e) => setCustomerType(e.target.value)}
                  >
                    <option value="regular">Regular Customer</option>
                    <option value="walk_in">Walk-in / In-Store Customer</option>
                    <option value="guest">Guest</option>
                    <option value="vip">VIP Customer</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label small">Delivery Address</label>
                  <input
                    type="text"
                    className="form-control"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House/Holding, Road, Area/Thana, District"
                  />
                </div>
              </div>
            </div>

            {/* Step 3: Add Products (Spreadsheet) */}
            <div className="bb-admin-card p-4 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <h2 className="h6 fw-bold mb-0 d-flex align-items-center gap-2" style={{ color: '#7C3AED' }}>
                  <span className="bb-step-badge bb-step-purple">3</span>
                  <span>Product Selection & Items</span>
                </h2>
                <span className="badge bg-light text-secondary border">
                  {validItems.length} Products • {totalQuantity} Total Units
                </span>
              </div>

              <div className="table-responsive" style={{ maxHeight: '520px', overflowY: 'auto' }}>
                <table className="table table-sm align-middle mb-0">
                  <thead className="table-light">
                    <tr className="small text-secondary text-uppercase">
                      <th style={{ width: '40px', textAlign: 'center' }}>#</th>
                      <th style={{ width: '110px' }}>Type</th>
                      <th style={{ minWidth: '240px' }}>Product Selection / Name</th>
                      <th style={{ minWidth: '150px' }}>Size & Color</th>
                      <th style={{ width: '115px', textAlign: 'right' }}>Price (BDT)</th>
                      <th style={{ width: '85px', textAlign: 'center' }}>Qty</th>
                      <th style={{ width: '95px', textAlign: 'right' }}>Discount</th>
                      <th style={{ width: '115px', textAlign: 'right' }}>Total (BDT)</th>
                      <th style={{ width: '45px', textAlign: 'center' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((row, idx) => {
                      const calculated = calculatedItems[idx];
                      const rowSearchResults = productSearchResults[row.rowId] || [];

                      return (
                        <tr key={row.rowId}>
                          <td style={{ textAlign: 'center', color: '#6B7280', fontWeight: 'bold' }}>
                            {idx + 1}
                          </td>

                          <td>
                            <select
                              className="form-select form-select-sm"
                              style={{ fontSize: '12px' }}
                              value={row.itemType}
                              onChange={(e) => {
                                const newType = e.target.value;
                                handleRowFieldChange(idx, 'itemType', newType);
                                if (newType === 'custom') {
                                  handleRowFieldChange(idx, 'productId', null);
                                  handleRowFieldChange(idx, 'variantId', null);
                                  handleRowFieldChange(idx, 'variants', []);
                                  handleRowFieldChange(idx, 'sku', 'CUST-' + Math.floor(1000 + Math.random() * 9000));
                                }
                              }}
                            >
                              <option value="inventory">In Stock</option>
                              <option value="custom">Custom Item</option>
                            </select>
                          </td>

                          {/* Product Selection */}
                          <td className="position-relative">
                            {row.itemType === 'inventory' ? (
                              <>
                                <input
                                  type="text"
                                  ref={idx === items.length - 1 ? activeSearchInputRef : null}
                                  className="form-control form-control-sm"
                                  value={row.searchQuery}
                                  onChange={(e) => handleProductSearchChange(idx, e.target.value)}
                                  onFocus={() => handleRowFieldChange(idx, 'showDropdown', true)}
                                  placeholder="Type name or SKU..."
                                />
                                {row.showDropdown && rowSearchResults.length > 0 && (
                                  <div
                                    className="list-group position-absolute shadow-lg border rounded bg-white"
                                    style={{
                                      zIndex: 1050,
                                      left: 0,
                                      right: 0,
                                      top: '100%',
                                      maxHeight: '260px',
                                      overflowY: 'auto'
                                    }}
                                  >
                                    {rowSearchResults.map((prod) => (
                                      <button
                                        key={prod.id}
                                        type="button"
                                        className="list-group-item list-group-item-action d-flex align-items-center justify-content-between p-2"
                                        onClick={() => handleSelectProduct(idx, prod)}
                                      >
                                        <div className="d-flex align-items-center gap-2 overflow-hidden">
                                          {prod.image ? (
                                            <img
                                              src={prod.image}
                                              alt={prod.name}
                                              style={{ width: '28px', height: '28px', objectFit: 'cover', borderRadius: '4px' }}
                                              onError={(e) => { e.target.style.display = 'none'; }}
                                            />
                                          ) : (
                                            <Package size={20} color="#650D23" />
                                          )}
                                          <div className="text-truncate text-start">
                                            <div className="fw-semibold text-truncate small">{prod.name}</div>
                                            <div className="text-muted" style={{ fontSize: '11px' }}>
                                              SKU: {prod.sku} • Price: ৳{prod.regularPrice / 100}
                                            </div>
                                          </div>
                                        </div>
                                        <span className={`badge ${prod.stock > 0 ? 'bb-badge-success' : 'bb-badge-danger'}`} style={{ fontSize: '10px' }}>
                                          Stock: {prod.stock}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </>
                            ) : (
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                value={row.title}
                                onChange={(e) => handleRowFieldChange(idx, 'title', e.target.value)}
                                placeholder="Custom item description..."
                              />
                            )}
                          </td>

                          {/* Size & Color */}
                          <td>
                            {row.itemType === 'inventory' ? (
                              row.variants && row.variants.length > 0 ? (
                                <select
                                  className="form-select form-select-sm"
                                  style={{ fontSize: '12px' }}
                                  value={row.selectedVariantId}
                                  onChange={(e) => handleVariantChange(idx, e.target.value)}
                                >
                                  {row.variants.map((v) => (
                                    <option key={v.id} value={v.id}>
                                      {v.size || ''} {v.color ? `(${v.color})` : ''} • Stock: {v.stock}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="small text-muted" style={{ fontSize: '12px' }}>
                                  Standard • Stock: {row.stock || 0}
                                </span>
                              )
                            ) : (
                              <div className="d-flex gap-1">
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  style={{ fontSize: '11px' }}
                                  value={row.size}
                                  onChange={(e) => handleRowFieldChange(idx, 'size', e.target.value)}
                                  placeholder="Size"
                                />
                                <input
                                  type="number"
                                  className="form-control form-control-sm"
                                  style={{ fontSize: '11px', width: '70px' }}
                                  value={row.purchaseCost || ''}
                                  onChange={(e) => handleRowFieldChange(idx, 'purchaseCost', e.target.value)}
                                  placeholder="Cost ৳"
                                  title="Item Acquisition Cost"
                                />
                              </div>
                            )}
                          </td>

                          {/* Price */}
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              className="form-control form-control-sm text-end fw-semibold"
                              value={row.unitPrice}
                              onChange={(e) => handleRowFieldChange(idx, 'unitPrice', e.target.value)}
                            />
                          </td>

                          {/* Quantity */}
                          <td>
                            <input
                              type="number"
                              min="1"
                              className="form-control form-control-sm text-center fw-bold"
                              value={row.quantity}
                              onChange={(e) => handleRowFieldChange(idx, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                            />
                          </td>

                          {/* Line Discount */}
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              className="form-control form-control-sm text-end"
                              value={row.itemDiscount}
                              onChange={(e) => handleRowFieldChange(idx, 'itemDiscount', Math.max(0, parseInt(e.target.value) || 0))}
                            />
                          </td>

                          {/* Line Total */}
                          <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#1F2937' }}>
                            ৳{calculated.lineTotal.toLocaleString()}
                          </td>

                          {/* Remove */}
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-danger p-0"
                              title="Remove item"
                              onClick={() => handleRemoveRow(idx)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-3 d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="btn btn-blue btn-sm d-inline-flex align-items-center gap-1 shadow-sm"
                  onClick={handleAddRow}
                >
                  <Plus size={16} />
                  <span>+ Add Product</span>
                </button>
                <button
                  type="button"
                  className="btn btn-purple btn-sm d-inline-flex align-items-center gap-1 shadow-sm"
                  onClick={() => {
                    setRows(prev => [
                      ...prev,
                      {
                        itemType: 'custom',
                        productId: '',
                        productName: '',
                        sku: '',
                        selectedVariantId: '',
                        size: '',
                        color: '',
                        unitPrice: '',
                        quantity: 1,
                        discountBDT: 0,
                        lineTotal: 0,
                        searchTerm: '',
                        isSearching: false,
                        searchResults: []
                      }
                    ]);
                  }}
                >
                  <Plus size={16} />
                  <span>+ Add Custom Item</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: Step 4 Payment & Summary */}
          <div className="col-12 col-xl-4 col-lg-5">
            <div className="bb-admin-card p-4 mb-4">
              <h2 className="h6 fw-bold mb-3 d-flex align-items-center gap-2" style={{ color: '#15803D' }}>
                <span className="bb-step-badge bb-step-green">4</span>
                <span>Payment & Summary</span>
              </h2>

              <div className="d-flex justify-content-between mb-2 small text-secondary">
                <span>Products Subtotal:</span>
                <span className="fw-bold text-dark">৳{invoiceSubtotal.toLocaleString()}</span>
              </div>

              {/* Overall Discount */}
              <div className="mb-2">
                <label className="form-label x-small text-secondary mb-1">Invoice Discount</label>
                <div className="input-group input-group-sm">
                  <select
                    className="form-select"
                    style={{ maxWidth: '85px' }}
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value)}
                  >
                    <option value="fixed">৳ (BDT)</option>
                    <option value="percentage">%</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                  />
                </div>
              </div>

              {/* Delivery charge */}
              {fulfillmentMethod === 'courier' && (
                <div className="mb-2">
                  <label className="form-label x-small text-secondary mb-1">Delivery Fee (BDT)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control form-control-sm"
                    value={deliveryCharge}
                    onChange={(e) => setDeliveryCharge(e.target.value)}
                  />
                </div>
              )}

              <hr className="my-3" style={{ borderColor: 'var(--admin-border)' }} />

              <div className="d-flex justify-content-between mb-3 p-2 rounded" style={{ backgroundColor: '#EAF8EE', border: '1px solid #BBF7D0' }}>
                <span className="fw-bold fs-5" style={{ color: '#15803D' }}>Grand Total:</span>
                <span className="fw-bold fs-5" style={{ color: '#15803D' }}>৳{grandTotal.toLocaleString()}</span>
              </div>

              {/* Payment Section */}
              <div className="form-check form-switch mb-3">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="initialPayCheck"
                  checked={recordInitialPayment}
                  onChange={(e) => setRecordInitialPayment(e.target.checked)}
                />
                <label className="form-check-label small fw-semibold text-dark" htmlFor="initialPayCheck">
                  Receive Advance / Full Payment Now
                </label>
              </div>

              {recordInitialPayment && (
                <div className="p-3 rounded mb-3 bg-light border">
                  <div className="mb-2">
                    <label className="form-label x-small text-secondary mb-1">Payment Method</label>
                    <select
                      className="form-select form-select-sm"
                      value={initialPayMethod}
                      onChange={(e) => setInitialPayMethod(e.target.value)}
                    >
                      <option value="cash">Cash in Hand</option>
                      <option value="bkash">bKash</option>
                      <option value="nagad">Nagad</option>
                      <option value="bank_transfer">Bank Transfer</option>
                    </select>
                  </div>
                  <div className="mb-2">
                    <label className="form-label x-small text-secondary mb-1">Deposit To Account</label>
                    <select
                      className="form-select form-select-sm"
                      value={initialPayAccountId}
                      onChange={(e) => setInitialPayAccountId(e.target.value)}
                    >
                      {accounts.map((a) => (
                        <option key={a._id} value={a._id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-2">
                    <label className="form-label x-small text-secondary mb-1">Received Amount (BDT)</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control form-control-sm"
                      value={initialPayAmount}
                      onChange={(e) => setInitialPayAmount(e.target.value)}
                      placeholder="Amount received"
                    />
                  </div>
                </div>
              )}

              <div className="d-flex justify-content-between mb-1 small text-secondary">
                <span>Money Received:</span>
                <span className="text-success fw-bold">৳{paidBDT.toLocaleString()}</span>
              </div>
              <div className="d-flex justify-content-between mb-3 small text-secondary">
                <span>Amount Due (COD / Receivable):</span>
                <span className="fw-bold" style={{ color: '#C2410C' }}>৳{outstandingBDT.toLocaleString()}</span>
              </div>

              <div className="mb-3">
                <label className="form-label x-small text-secondary mb-1">Initial Order Status</label>
                <select
                  className="form-select form-select-sm"
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value)}
                >
                  <option value="confirmed">Confirmed (Reserve Inventory)</option>
                  <option value="delivered">Delivered / Handed Over (Deduct Stock)</option>
                  <option value="draft">Save as Draft (No stock deduction)</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="form-label x-small text-secondary mb-1">Internal Note</label>
                <textarea
                  rows="2"
                  className="form-control form-control-sm"
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Notes about customer or order requirements"
                ></textarea>
              </div>

              <button
                type="submit"
                className="btn btn-burgundy w-100 py-2 shadow-sm d-flex align-items-center justify-content-center gap-2"
                disabled={saving}
              >
                <Save size={18} />
                <span>{saving ? 'Saving Invoice...' : 'Complete & Save Invoice'}</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
