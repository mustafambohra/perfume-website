import React, { useState, useRef, useEffect } from 'react';
import { Product, View } from '../../types';
import { productService } from '../../services/productService';
import { OptimizedImage } from '../ui/OptimizedImage';
import { orderService, OrderData } from '../../services/orderService';
import { newsletterService, NewsletterSubscription } from '../../services/newsletterService';
import { Plus, Edit2, Trash2, X, Save, Image as ImageIcon, Tag, Info, List, User as UserIcon, Upload, Code, FileSpreadsheet, ShoppingBag, Package, Phone, Mail, MapPin, Calendar, Clock, Loader2, RefreshCw, Send, ChevronLeft, ChevronRight, Search, SlidersHorizontal, FlaskConical } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import { SupplierWorkflow } from './SupplierWorkflow';

interface AdminDashboardProps {
  products: Product[];
  onProductsChange: () => void;
  navigateTo: (view: View) => void;
  formatPrice: (price: number) => string;
}

export function AdminDashboard({ products, onProductsChange, navigateTo, formatPrice }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'newsletter' | 'suppliers'>('products');
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [subscriptions, setSubscriptions] = useState<NewsletterSubscription[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkMode, setBulkMode] = useState<'json' | 'excel'>('excel');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [isLoadingNewsletter, setIsLoadingNewsletter] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [bulkJson, setBulkJson] = useState('');
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [pendingProducts, setPendingProducts] = useState<Omit<Product, 'id'>[] | null>(null);

  // Search & Pagination States
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [productsPage, setProductsPage] = useState(1);
  const [productsPerPage, setProductsPerPage] = useState(12);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersPerPage, setOrdersPerPage] = useState(10);

  const [newsletterSearch, setNewsletterSearch] = useState('');
  const [newsletterPage, setNewsletterPage] = useState(1);
  const [newsletterPerPage, setNewsletterPerPage] = useState(15);

  const DEFAULT_IMAGE = 'https://ik.imagekit.io/fy8fm0juh/freepik_change-the-background-of-_2801646402.png';

  // Products filtering & pagination
  const productCategories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
  const filteredProducts = products.filter(p => {
    const matchesSearch = !productSearch || 
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(productSearch.toLowerCase())) ||
      (p.inspiredBy && p.inspiredBy.toLowerCase().includes(productSearch.toLowerCase())) ||
      (p.category && p.category.toLowerCase().includes(productSearch.toLowerCase()));
    const matchesCategory = productCategoryFilter === 'all' || p.category === productCategoryFilter;
    return matchesSearch && matchesCategory;
  });
  const totalProductPages = Math.max(1, Math.ceil(filteredProducts.length / productsPerPage));
  const currentProductsPage = Math.min(productsPage, totalProductPages);
  const paginatedProducts = filteredProducts.slice(
    (currentProductsPage - 1) * productsPerPage,
    currentProductsPage * productsPerPage
  );

  // Orders filtering & pagination
  const filteredOrders = orders.filter(o => {
    const query = orderSearch.toLowerCase();
    const matchesSearch = !orderSearch || 
      (o.id && o.id.toLowerCase().includes(query)) ||
      (o.shippingDetails?.firstName && o.shippingDetails.firstName.toLowerCase().includes(query)) ||
      (o.shippingDetails?.lastName && o.shippingDetails.lastName.toLowerCase().includes(query)) ||
      (o.shippingDetails?.email && o.shippingDetails.email.toLowerCase().includes(query)) ||
      (o.shippingDetails?.phone && o.shippingDetails.phone.includes(query)) ||
      (o.referralCodeUsed && o.referralCodeUsed.toLowerCase().includes(query));
    const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });
  const totalOrderPages = Math.max(1, Math.ceil(filteredOrders.length / ordersPerPage));
  const currentOrdersPage = Math.min(ordersPage, totalOrderPages);
  const paginatedOrders = filteredOrders.slice(
    (currentOrdersPage - 1) * ordersPerPage,
    currentOrdersPage * ordersPerPage
  );

  // Newsletter filtering & pagination
  const filteredSubscriptions = subscriptions.filter(s => {
    return !newsletterSearch || s.email.toLowerCase().includes(newsletterSearch.toLowerCase());
  });
  const totalNewsletterPages = Math.max(1, Math.ceil(filteredSubscriptions.length / newsletterPerPage));
  const currentNewsletterPage = Math.min(newsletterPage, totalNewsletterPages);
  const paginatedSubscriptions = filteredSubscriptions.slice(
    (currentNewsletterPage - 1) * newsletterPerPage,
    currentNewsletterPage * newsletterPerPage
  );

  const renderPaginationControls = (
    currentPage: number,
    totalPages: number,
    totalItems: number,
    itemsPerPage: number,
    onPageChange: (page: number) => void,
    onItemsPerPageChange?: (size: number) => void,
    pageSizeOptions: number[] = [12, 24, 48]
  ) => {
    if (totalItems === 0) return null;
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    return (
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-6 border-t border-gray-100 mt-8">
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-gray-500">
          <span>
            Showing <strong className="text-mahogany font-bold">{startItem}</strong>–<strong className="text-mahogany font-bold">{endItem}</strong> of <strong className="text-mahogany font-bold">{totalItems}</strong> items
          </span>
          {onItemsPerPageChange && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold text-gray-400">Per page:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  onItemsPerPageChange(Number(e.target.value));
                  onPageChange(1);
                }}
                className="bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold px-2.5 py-1 text-mahogany focus:outline-none focus:ring-1 focus:ring-mahogany cursor-pointer"
              >
                {pageSizeOptions.map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-xl border border-gray-200 text-mahogany hover:bg-mahogany hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-mahogany transition-colors"
              title="Previous Page"
            >
              <ChevronLeft size={16} />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
              .reduce<(number | string)[]>((acc, p, index, array) => {
                if (index > 0 && p - (array[index - 1] as number) > 1) {
                  acc.push('...');
                }
                acc.push(p);
                return acc;
              }, [])
              .map((p, idx) => (
                typeof p === 'number' ? (
                  <button
                    key={idx}
                    onClick={() => onPageChange(p)}
                    className={`w-8 h-8 rounded-xl text-xs font-bold transition-all ${
                      currentPage === p 
                        ? 'bg-mahogany text-white shadow-md' 
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'
                    }`}
                  >
                    {p}
                  </button>
                ) : (
                  <span key={idx} className="px-1 text-gray-400 font-bold text-xs">...</span>
                )
              ))
            }

            <button
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-xl border border-gray-200 text-mahogany hover:bg-mahogany hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-mahogany transition-colors"
              title="Next Page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
    if (activeTab === 'orders') {
      fetchOrders();
    } else if (activeTab === 'newsletter') {
      fetchNewsletter();
    }
  }, [activeTab]);

  const fetchOrders = async () => {
    setIsLoadingOrders(true);
    try {
      const allOrders = await orderService.getAllOrders();
      setOrders(allOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  const fetchNewsletter = async () => {
    setIsLoadingNewsletter(true);
    try {
      const allSubs = await newsletterService.getSubscriptions();
      if (allSubs) setSubscriptions(allSubs);
    } catch (error) {
      console.error('Error fetching newsletter:', error);
    } finally {
      setIsLoadingNewsletter(false);
    }
  };

  const handleUpdateStatus = async (orderId: string, newStatus: OrderData['status']) => {
    setUpdatingOrderId(orderId);
    try {
      await orderService.updateOrderStatus(orderId, newStatus);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    } catch (error) {
      console.error('Error updating order status:', error);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Form State
  const [formData, setFormData] = useState<Omit<Product, 'id'>>({
    name: '',
    description: '',
    image: DEFAULT_IMAGE,
    category: '',
    gender: 'Unisex',
    inspiredBy: '',
    edp_50ml: 0,
    edp_100ml: 0,
    parfum_50ml: 0,
    parfum_100ml: 0,
    oil_3ml: 0,
    oil_6ml: 0,
    oil_12ml: 0,
    oil_50ml: 0,
    oil_100ml: 0,
    oil_250ml: 0,
    oil_500ml: 0,
    oil_1000ml: 0,
    molecule_50g: 0,
    molecule_100g: 0,
    molecule_250g: 0,
    molecule_500g: 0,
    molecule_1000g: 0,
    notes: {
      top: [],
      middle: [],
      base: []
    },
    isNewArrival: false,
    isBestSeller: false
  });

  const handleOpenModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        description: product.description,
        image: product.image || DEFAULT_IMAGE,
        category: product.category,
        gender: product.gender,
        inspiredBy: product.inspiredBy || '',
        edp_50ml: product.edp_50ml || 0,
        edp_100ml: product.edp_100ml || 0,
        parfum_50ml: product.parfum_50ml || 0,
        parfum_100ml: product.parfum_100ml || 0,
        oil_3ml: product.oil_3ml || 0,
        oil_6ml: product.oil_6ml || 0,
        oil_12ml: product.oil_12ml || 0,
        oil_50ml: product.oil_50ml || 0,
        oil_100ml: product.oil_100ml || 0,
        oil_250ml: product.oil_250ml || 0,
        oil_500ml: product.oil_500ml || 0,
        oil_1000ml: product.oil_1000ml || 0,
        molecule_50g: product.molecule_50g || 0,
        molecule_100g: product.molecule_100g || 0,
        molecule_250g: product.molecule_250g || 0,
        molecule_500g: product.molecule_500g || 0,
        molecule_1000g: product.molecule_1000g || 0,
        notes: product.notes || { top: [], middle: [], base: [] },
        isNewArrival: product.isNewArrival || false,
        isBestSeller: product.isBestSeller || false
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        description: '',
        image: DEFAULT_IMAGE,
        category: 'Signature',
        gender: 'Unisex',
        inspiredBy: '',
        edp_50ml: 0,
        edp_100ml: 0,
        parfum_50ml: 0,
        parfum_100ml: 0,
        oil_3ml: 0,
        oil_6ml: 0,
        oil_12ml: 0,
        oil_50ml: 0,
        oil_100ml: 0,
        oil_250ml: 0,
        oil_500ml: 0,
        oil_1000ml: 0,
        molecule_50g: 0,
        molecule_100g: 0,
        molecule_250g: 0,
        molecule_500g: 0,
        molecule_1000g: 0,
        notes: { top: [], middle: [], base: [] },
        isNewArrival: false,
        isBestSeller: false
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (editingProduct) {
        await productService.updateProduct(editingProduct.id, formData);
      } else {
        await productService.addProduct(formData);
      }
      onProductsChange();
      setIsModalOpen(false);
    } catch (error) {
      console.error('Error saving product:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkUpload = async () => {
    setIsLoading(true);
    setBulkError(null);
    try {
      const parsed = JSON.parse(bulkJson);
      const rawData = Array.isArray(parsed) ? parsed : parsed?.perfumes;
      if (!Array.isArray(rawData)) {
        throw new Error('Data must be an array of products or an object with a "perfumes" array');
      }

      const normalizeNotes = (notes: any) => {
        const clean = (arr: any) =>
          Array.isArray(arr)
            ? arr.map((s) => String(s).trim()).filter((s) => s && !s.toLowerCase().startsWith('loading'))
            : [];
        return {
          top: clean(notes?.top),
          middle: clean(notes?.middle),
          base: clean(notes?.base)
        };
      };

      const normalizeGender = (g: any): 'Male' | 'Female' | 'Unisex' => {
        if (!g) return 'Unisex';
        const lower = String(g).trim().toLowerCase();
        if (lower === 'male' || lower === 'men') return 'Male';
        if (lower === 'female' || lower === 'women') return 'Female';
        return 'Unisex';
      };
      
      // Clean and validate data
      const data = rawData.map((p, index) => {
        if (!p.name) {
          throw new Error(`Product at index ${index} is missing required field (name)`);
        }
        
        // Only include allowed fields to satisfy Firestore security rules
        return {
          name: p.name,
          description: p.description || '',
          image: p.image || p.imageUrl || DEFAULT_IMAGE,
          category: p.category || 'Perfumes',
          gender: normalizeGender(p.gender),
          inspiredBy: p.inspiredBy || p.brand || '',
          edp_50ml: p.edp_50ml || 0,
          edp_100ml: p.edp_100ml || 0,
          parfum_50ml: p.parfum_50ml || 0,
          parfum_100ml: p.parfum_100ml || 0,
          oil_3ml: p.oil_3ml || 0,
          oil_6ml: p.oil_6ml || 0,
          oil_12ml: p.oil_12ml || 0,
          oil_50ml: p.oil_50ml || 0,
          oil_100ml: p.oil_100ml || 0,
          oil_250ml: p.oil_250ml || 0,
          oil_500ml: p.oil_500ml || 0,
          oil_1000ml: p.oil_1000ml || 0,
          molecule_50g: p.molecule_50g || 0,
          molecule_100g: p.molecule_100g || 0,
          molecule_250g: p.molecule_250g || 0,
          molecule_500g: p.molecule_500g || 0,
          molecule_1000g: p.molecule_1000g || 0,
          notes: normalizeNotes(p.notes),
          isNewArrival: p.isNewArrival === true || p.isNewArrival === 'true' || false,
          isBestSeller: p.isBestSeller === true || p.isBestSeller === 'true' || false
        };
      });

      if (!window.confirm(`This will DELETE all current perfumes and replace them with these ${data.length} items. Are you sure?`)) {
        setIsLoading(false);
        return;
      }

      await productService.deleteAllProducts();
      await productService.addProductsBatch(data);
      onProductsChange();
      setIsBulkModalOpen(false);
      setBulkJson('');
    } catch (error: any) {
      console.error('Bulk upload error:', error);
      let msg = typeof error === 'string' ? error : error.message;
      try {
        const parsed = JSON.parse(msg);
        if (parsed.error) msg = parsed.error;
      } catch (e) {
        // not a json error string
      }
      setBulkError(msg || 'Invalid JSON format');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setBulkError(null);

    const reader = new FileReader();
    reader.onerror = () => {
      setBulkError('Failed to read file');
      setIsLoading(false);
    };
    reader.onload = async (evt) => {
      console.log('File loaded from browser...');
      try {
        const dataBuffer = evt.target?.result;
        if (!dataBuffer) {
          console.error('Data buffer is empty or null');
          throw new Error('Could not read file data');
        }
        
        console.log('Reading workbook with XLSX...');
        const wb = XLSX.read(dataBuffer, { type: 'array' });
        const wsname = wb.SheetNames[0];
        console.log('Using sheet:', wsname);
        const ws = wb.Sheets[wsname];
        
        const rawRows = XLSX.utils.sheet_to_json(ws);
        console.log('Raw rows extracted:', rawRows.length);
        
        // Filter out completely empty rows
        const data = rawRows.filter((row: any) => Object.keys(row).length >= 1);
        console.log('Data rows after basic filter:', data.length);

        if (data.length === 0) {
          console.warn('No products found in Excel. Row keys found:', rawRows[0] ? Object.keys(rawRows[0]) : 'None');
          throw new Error('No product data found in the Excel sheet. Please check your columns.');
        }

        const parsePrice = (item: any, keywords: string[]) => {
          const keys = Object.keys(item);
          const foundKey = keys.find(k => keywords.some(kw => k.toLowerCase().replace(/\s/g, '').includes(kw.toLowerCase().replace(/\s/g, ''))));
          if (!foundKey) return 0;
          
          const val = item[foundKey];
          if (typeof val === 'number') return val;
          if (typeof val === 'string') {
            const cleaned = val.replace(/[^0-9.]/g, '');
            const parsed = parseFloat(cleaned);
            return isNaN(parsed) ? 0 : parsed;
          }
          return 0;
        };

        const getText = (item: any, keywords: string[], fallback = '') => {
          const keys = Object.keys(item);
          const foundKey = keys.find(k => keywords.some(kw => k.toLowerCase().replace(/\s/g, '').includes(kw.toLowerCase().replace(/\s/g, ''))));
          if (!foundKey) return fallback;
          const val = item[foundKey];
          return val === undefined || val === null ? fallback : String(val).trim();
        };

        const getNotes = (item: any, keywords: string[]) => {
          const text = getText(item, keywords);
          if (!text) return [];
          return text.split(',').map((s: string) => s.trim()).filter(Boolean);
        };

        const getGender = (item: any) => {
          const raw = getText(item, ['gender', 'sex'], 'Unisex').toLowerCase();
          if (raw.includes('mal') && !raw.includes('femal')) return 'Male';
          if (raw.includes('femal')) return 'Female';
          return 'Unisex';
        };

        console.log('Starting heavy mapping of products...');
        const formattedProducts = data.map((item: any, idx) => {
          const name = getText(item, ['name', 'productname', 'title']);
          
          // Cost and Category classification logic
          // Cost in catalog is original cost:
          // Prices: 1000+ -> Top, 600+ -> Super, 350+ -> A, < 350 -> Premium
          const rawCost = parsePrice(item, ['cost', 'originalcost', 'unitcost']);
          const rawPrice = parsePrice(item, ['sellngprice', 'price', 'sellingprice']);
          const refPrice = rawCost > 0 ? rawCost : rawPrice;

          const getCategoryFromPrice = (priceVal: number) => {
            if (priceVal >= 1000) return 'Top';
            if (priceVal >= 600) return 'Super';
            if (priceVal >= 350) return 'A';
            return 'Premium';
          };

          const rawCategory = getText(item, ['category', 'type', 'collection']);
          const category = rawCategory || (refPrice > 0 ? getCategoryFromPrice(refPrice) : 'Premium');
          
          // For quantities 250ml and above, add 30% margin + 5% tax to original cost if cost is available
          // (Price = cost * 1.30 * 1.05 = cost * 1.365)
          const applyMarginAndTax = (costVal: number, parsedVal: number) => {
            if (costVal > 0) {
              return Math.round(costVal * 1.30 * 1.05 * 100) / 100;
            }
            return parsedVal;
          };

          const rawOil250 = parsePrice(item, ['250ml', 'oil250ml', 'oil250', '250mloil', '250oil']);
          const rawOil500 = parsePrice(item, ['500ml', 'oil500ml', 'oil500', '500mloil', '500oil']);
          const rawOil1000 = parsePrice(item, ['1000ml', 'oil1000ml', 'oil1000', '1000mloil', '1000oil', '1kgoil', '1kg']);

          const rawMol250 = parsePrice(item, ['molecule250g', '250g', '250gmol']);
          const rawMol500 = parsePrice(item, ['molecule500g', '500g', '500gmol']);
          const rawMol1000 = parsePrice(item, ['molecule1000g', '1000g', '1000gmol', '1kgmol']);

          return {
            name: name || `Product ${idx + 1}`,
            description: getText(item, ['description', 'desc', 'summary', 'about']),
            image: DEFAULT_IMAGE,
            category,
            gender: getGender(item) as any,
            inspiredBy: getText(item, ['inspiredby', 'inspired', 'inspiration']),
            price: parsePrice(item, ['sellngprice', 'price', 'sellingprice']),
            edp_50ml: parsePrice(item, ['edp50', '50edp', 'edp50ml']),
            edp_100ml: parsePrice(item, ['edp100', '100edp', 'edp100ml']),
            parfum_50ml: parsePrice(item, ['parfum50', '50parfum', 'parfum50ml']),
            parfum_100ml: parsePrice(item, ['parfum100', '100parfum', 'parfum100ml']),
            oil_3ml: parsePrice(item, ['oil3ml', 'oil3', '3mloil', '3oil']),
            oil_6ml: parsePrice(item, ['6ml', 'oil6ml', 'oil6', '6mloil', '6oil']),
            oil_12ml: parsePrice(item, ['12ml', 'oil12ml', 'oil12', '12mloil', '12oil']),
            oil_50ml: parsePrice(item, ['50ml', 'oil50ml', 'oil50', '50mloil', '50oil']),
            oil_100ml: parsePrice(item, ['100ml', 'oil100ml', 'oil100', '100mloil', '100oil']),
            oil_250ml: rawOil250 > 0 ? applyMarginAndTax(rawOil250, rawOil250) : 0,
            oil_500ml: rawOil500 > 0 ? applyMarginAndTax(rawOil500, rawOil500) : 0,
            oil_1000ml: rawOil1000 > 0 ? applyMarginAndTax(rawOil1000, rawOil1000) : 0,
            molecule_50g: parsePrice(item, ['molecule50g', '50g', '50gmol']),
            molecule_100g: parsePrice(item, ['molecule100g', '100g', '100gmol']),
            molecule_250g: rawMol250 > 0 ? applyMarginAndTax(rawMol250, rawMol250) : 0,
            molecule_500g: rawMol500 > 0 ? applyMarginAndTax(rawMol500, rawMol500) : 0,
            molecule_1000g: rawMol1000 > 0 ? applyMarginAndTax(rawMol1000, rawMol1000) : 0,
            notes: {
              top: getNotes(item, ['topnotes', 'top', 'head']),
              middle: getNotes(item, ['middlenotes', 'middle', 'heart', 'mid']),
              base: getNotes(item, ['basenotes', 'base', 'foundation']),
            },
            isNewArrival: getText(item, ['newarrival', 'new']).toLowerCase() === 'true' || getText(item, ['newarrival', 'new']).toLowerCase() === 'yes',
            isBestSeller: getText(item, ['bestseller', 'best']).toLowerCase() === 'true' || getText(item, ['bestseller', 'best']).toLowerCase() === 'yes',
          };
        });

        // Deduplicate Excel rows by product name to prevent inserting multiple duplicates into the database
        const seenNames = new Set<string>();
        const uniqueFormattedProducts: typeof formattedProducts = [];
        for (const p of formattedProducts) {
          const k = p.name.trim().toLowerCase();
          if (seenNames.has(k)) continue;
          seenNames.add(k);
          uniqueFormattedProducts.push(p);
        }

        console.log('Successfully mapped products count:', uniqueFormattedProducts.length);
        setPendingProducts(uniqueFormattedProducts);
      } catch (error: any) {
        console.error('Excel upload error:', error);
        let msg = typeof error === 'string' ? error : error.message;
        try {
          const parsed = JSON.parse(msg);
          if (parsed.error) msg = parsed.error;
        } catch (e) {
          // not a json error string
        }
        setBulkError(msg || 'Error parsing Excel file');
        setIsLoading(false);
      } finally {
        setIsLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const confirmBulkUpload = async () => {
    if (!pendingProducts) return;
    setIsLoading(true);
    setBulkError(null);
    try {
      await productService.deleteAllProducts();
      await productService.addProductsBatch(pendingProducts);
      onProductsChange();
      setIsBulkModalOpen(false);
      setPendingProducts(null);
    } catch (error: any) {
      console.error('Bulk upload processing error:', error);
      let msg = typeof error === 'string' ? error : error.message;
      try {
        const parsed = JSON.parse(msg);
        if (parsed.error) msg = parsed.error;
      } catch (e) { }
      setBulkError(msg || 'Error uploading products');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    setIsDeleting(id);
    try {
      await productService.deleteProduct(id);
      onProductsChange();
    } catch (error) {
      console.error('Error deleting product:', error);
    } finally {
      setIsDeleting(null);
    }
  };

  const exampleJson = JSON.stringify([
    {
      "name": "Sandalwood Noir",
      "description": "A deep, smoky blend of Mysore sandalwood and dark spices.",
      "category": "Signature",
      "gender": "Unisex",
      "inspiredBy": "Santal 33",
      "edp_50ml": 45,
      "edp_100ml": 75,
      "parfum_50ml": 60,
      "parfum_100ml": 95,
      "oil_3ml": 10,
      "oil_6ml": 15,
      "oil_12ml": 25,
      "oil_50ml": 80,
      "oil_100ml": 150,
      "oil_250ml": 300,
      "oil_500ml": 550,
      "oil_1000ml": 1000,
      "notes": {
        "top": ["Saffron", "Cardamom"],
        "middle": ["Sandalwood", "Rose"],
        "base": ["Agarwood", "Amber"]
      }
    }
  ], null, 2);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-12">
        <div>
          <h1 className="text-3xl font-serif font-bold text-mahogany mb-2 uppercase tracking-widest">Admin Dashboard</h1>
          <p className="text-gray-500">Manage your fragrance catalog and inventory.</p>
        </div>
        <div className="flex gap-3">
          {activeTab === 'products' && (
            <>
              <button 
                onClick={async () => {
                  if (window.confirm('This will ensure all local perfumes from constants.ts are in the database. Existing ones will be skipped based on name. Continue?')) {
                    setIsLoading(true);
                    try {
                      // Import directly here to avoid circular dependency problems or just use constants
                      const { PRODUCTS } = await import('../../constants');
                      const currentProductNames = new Set(products.map(p => p.name));
                      const toAdd = PRODUCTS.filter(p => !currentProductNames.has(p.name));
                      
                      if (toAdd.length > 0) {
                        await productService.addProductsBatch(toAdd.map(p => {
                          const { id, ...rest } = p;
                          return rest;
                        }));
                        onProductsChange();
                        alert(`Added ${toAdd.length} missing products successfully.`);
                      } else {
                        alert('Database is already up to date with local constants.');
                      }
                    } catch (e) {
                      console.error('Sync failed:', e);
                      alert('Sync failed. See console.');
                    } finally {
                      setIsLoading(false);
                    }
                  }
                }}
                disabled={isLoading}
                className="flex items-center gap-2 bg-mahogany/10 text-mahogany px-6 py-3 rounded-xl font-semibold hover:bg-mahogany/20 transition-all border border-mahogany/20"
              >
                <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                <span>Sync with Local</span>
              </button>
              <button 
                onClick={() => setIsBulkModalOpen(true)}
                className="flex items-center gap-2 bg-mahogany/5 text-mahogany px-6 py-3 rounded-xl font-semibold hover:bg-mahogany/10 transition-all border border-mahogany/10"
              >
                <Upload size={20} />
                <span>Bulk Import</span>
              </button>
              <button 
                onClick={() => handleOpenModal()}
                className="flex items-center gap-2 bg-mahogany text-cream px-6 py-3 rounded-xl font-semibold hover:bg-black transition-all shadow-lg shadow-mahogany/20 group"
              >
                <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                <span>New Fragrance</span>
              </button>
            </>
          )}
          {activeTab === 'orders' && (
            <button 
              onClick={fetchOrders}
              disabled={isLoadingOrders}
              className="flex items-center gap-2 bg-mahogany/5 text-mahogany px-6 py-3 rounded-xl font-semibold hover:bg-mahogany/10 transition-all border border-mahogany/10 disabled:opacity-50"
            >
              <RefreshCw size={20} className={isLoadingOrders ? 'animate-spin' : ''} />
              <span>Refresh Orders</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex bg-mahogany/5 p-1.5 rounded-2xl mb-12 max-w-xl">
        <button 
          onClick={() => setActiveTab('products')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'products' ? 'bg-mahogany text-cream shadow-xl' : 'text-mahogany/60 hover:text-mahogany'}`}
        >
          <Package size={16} />
          Products
        </button>
        <button 
          onClick={() => setActiveTab('orders')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'orders' ? 'bg-mahogany text-cream shadow-xl' : 'text-mahogany/60 hover:text-mahogany'}`}
        >
          <ShoppingBag size={16} />
          Orders
        </button>
        <button 
          onClick={() => setActiveTab('newsletter')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'newsletter' ? 'bg-mahogany text-cream shadow-xl' : 'text-mahogany/60 hover:text-mahogany'}`}
        >
          <Mail size={16} />
          Newsletter
        </button>
        <button 
          onClick={() => setActiveTab('suppliers')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'suppliers' ? 'bg-mahogany text-cream shadow-xl' : 'text-mahogany/60 hover:text-mahogany'}`}
        >
          <FlaskConical size={16} />
          Oil Suppliers
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'products' ? (
          <motion.div 
            key="products"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Products Search & Filter Header */}
            <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search products by name, category, or notes..."
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setProductsPage(1);
                  }}
                  className="w-full pl-11 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-mahogany focus:outline-none focus:ring-2 focus:ring-mahogany/20"
                />
                {productSearch && (
                  <button 
                    onClick={() => { setProductSearch(''); setProductsPage(1); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs">
                  <SlidersHorizontal size={14} className="text-gray-400" />
                  <span className="text-[10px] uppercase font-bold text-gray-400">Category:</span>
                  <select
                    value={productCategoryFilter}
                    onChange={(e) => {
                      setProductCategoryFilter(e.target.value);
                      setProductsPage(1);
                    }}
                    className="bg-transparent text-xs font-bold text-mahogany focus:outline-none cursor-pointer"
                  >
                    <option value="all">All Categories ({products.length})</option>
                    {productCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {paginatedProducts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProducts.map((product) => (
                  <motion.div 
                    layout
                    key={product.id}
                    className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
                  >
                    <div className="aspect-[4/5] relative overflow-hidden group">
                      <OptimizedImage 
                        src={product.image} 
                        alt={"MB " + product.name} 
                        aspectRatio="aspect-[4/5]"
                        className="group-hover:scale-110 transition-transform duration-700"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <button 
                          onClick={() => handleOpenModal(product)}
                          className="p-3 bg-white text-mahogany rounded-full hover:scale-110 transition-transform"
                        >
                          <Edit2 size={20} />
                        </button>
                        <button 
                          onClick={() => handleDelete(product.id)}
                          className="p-3 bg-white text-red-600 rounded-full hover:scale-110 transition-transform"
                          disabled={isDeleting === product.id}
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                      <div className="absolute top-4 left-4 flex gap-2">
                        <span className="px-3 py-1 bg-white/90 backdrop-blur-sm text-[10px] font-bold uppercase tracking-widest rounded-full shadow-sm text-mahogany">
                          {product.category}
                        </span>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-serif font-bold text-lg text-mahogany uppercase tracking-wider">MB {product.name}</h3>
                          <span className="font-bold text-mahogany text-sm">
                            From {(() => {
                              const prices = [
                                product.edp_50ml, product.edp_100ml, 
                                product.parfum_50ml, product.parfum_100ml,
                                product.oil_3ml, product.oil_6ml, product.oil_12ml,
                                product.oil_50ml, product.oil_100ml, product.oil_250ml,
                                product.oil_500ml, product.oil_1000ml
                              ].filter((p): p is number => typeof p === 'number' && p > 0);
                              return formatPrice(prices.length > 0 ? Math.min(...prices) : 0);
                            })()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 line-clamp-2 mb-4">{product.description}</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-50">
                        {product.inspiredBy ? (
                          <span className="text-[10px] font-medium text-mahogany/60 italic truncate max-w-[180px]">Inspired by {product.inspiredBy}</span>
                        ) : <span />}
                        <div className="flex gap-1.5 ml-auto">
                          {product.isNewArrival && <span className="bg-black text-white text-[8px] px-2 py-0.5 rounded font-bold">NEW</span>}
                          {product.isBestSeller && <span className="bg-[#B49960] text-white text-[8px] px-2 py-0.5 rounded font-bold">BEST SELLER</span>}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="py-24 text-center bg-white rounded-3xl border border-dashed border-gray-200">
                <Package size={44} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">No fragrances match your search criteria.</p>
                <button 
                  onClick={() => { setProductSearch(''); setProductCategoryFilter('all'); }}
                  className="mt-4 text-xs font-bold text-mahogany underline"
                >
                  Clear Filters
                </button>
              </div>
            )}

            {renderPaginationControls(
              currentProductsPage,
              totalProductPages,
              filteredProducts.length,
              productsPerPage,
              setProductsPage,
              setProductsPerPage,
              [12, 24, 48]
            )}
          </motion.div>
        ) : activeTab === 'orders' ? (
          <motion.div 
            key="orders"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Orders Search & Filter Header */}
            <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search orders by ID, customer name, email, phone..."
                  value={orderSearch}
                  onChange={(e) => {
                    setOrderSearch(e.target.value);
                    setOrdersPage(1);
                  }}
                  className="w-full pl-11 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-mahogany focus:outline-none focus:ring-2 focus:ring-mahogany/20"
                />
                {orderSearch && (
                  <button 
                    onClick={() => { setOrderSearch(''); setOrdersPage(1); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs">
                  <SlidersHorizontal size={14} className="text-gray-400" />
                  <span className="text-[10px] uppercase font-bold text-gray-400">Status:</span>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => {
                      setOrderStatusFilter(e.target.value);
                      setOrdersPage(1);
                    }}
                    className="bg-transparent text-xs font-bold text-mahogany focus:outline-none cursor-pointer capitalize"
                  >
                    <option value="all">All Statuses ({orders.length})</option>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                  </select>
                </div>
              </div>
            </div>

            {isLoadingOrders ? (
              <div className="py-24 text-center">
                <Loader2 className="animate-spin mx-auto text-mahogany mb-4" size={48} />
                <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Loading orders...</p>
              </div>
            ) : paginatedOrders.length > 0 ? (
              <div className="space-y-4">
                {paginatedOrders.map((order) => (
                  <div key={order.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden p-8">
                    <div className="flex flex-col md:flex-row justify-between gap-8">
                       <div className="space-y-4">
                          <div className="flex items-center gap-4">
                             <div className="p-3 bg-mahogany/5 rounded-2xl text-mahogany">
                               <Package size={24} />
                             </div>
                             <div>
                                <h3 className="text-xl font-serif font-bold text-mahogany uppercase tracking-widest">Order #{order.id?.slice(-8).toUpperCase()}</h3>
                                <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest flex items-center gap-2">
                                   <Calendar size={12} /> {order.createdAt ? format(order.createdAt.toDate(), 'MMMM d, yyyy h:mm a') : 'Recently'}
                                </p>
                             </div>
                          </div>

                          <div className="grid grid-cols-2 gap-8 text-[10px] uppercase tracking-widest font-bold">
                             <div className="space-y-2">
                                <p className="text-mahogany/40 flex items-center gap-2"><MapPin size={12} /> Shipping Address</p>
                                <div className="text-gray-600 leading-relaxed font-semibold">
                                   <p>{order.shippingDetails.firstName} {order.shippingDetails.lastName}</p>
                                   <p>{order.shippingDetails.address}</p>
                                   <p>{order.shippingDetails.city}, {order.shippingDetails.state} {order.shippingDetails.zip}</p>
                                </div>
                             </div>
                             <div className="space-y-2">
                                <p className="text-mahogany/40 flex items-center gap-2"><Phone size={12} /> Contact</p>
                                <div className="text-gray-600 font-semibold">
                                   <p>{order.shippingDetails.phone}</p>
                                   <p className="lowercase tracking-normal">{order.shippingDetails.email}</p>
                                </div>
                             </div>
                          </div>
                          
                          {order.referralCodeUsed && (
                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 rounded-lg border border-green-100">
                               <Tag size={12} />
                               <span className="text-[10px] font-bold uppercase tracking-widest">Referral Used: {order.referralCodeUsed} (-{order.discountAmount} AED)</span>
                            </div>
                          )}
                       </div>

                       <div className="flex flex-col md:items-end justify-between gap-6">
                          <div className="text-right">
                             <p className="text-[10px] font-bold uppercase tracking-widest text-mahogany/40 mb-2">Order Status</p>
                             <div className="relative">
                                <select 
                                   value={order.status}
                                   disabled={updatingOrderId === order.id}
                                   onChange={(e) => handleUpdateStatus(order.id!, e.target.value as any)}
                                   className={`appearance-none bg-mahogany/5 border-none rounded-xl px-10 py-3 text-[10px] font-bold uppercase tracking-widest text-mahogany focus:ring-2 focus:ring-mahogany/20 cursor-pointer min-w-[200px] text-center ${updatingOrderId === order.id ? 'opacity-50 cursor-wait' : ''}`}
                                >
                                   <option value="pending">Pending</option>
                                   <option value="processing">Processing</option>
                                   <option value="shipped">Shipped</option>
                                   <option value="delivered">Delivered</option>
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                                   {updatingOrderId === order.id ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                                </div>
                             </div>
                          </div>

                          <div className="bg-mahogany/5 rounded-2xl p-6 text-right min-w-[200px]">
                             <p className="text-[10px] font-bold uppercase tracking-widest text-mahogany/40 mb-1">Grand Total</p>
                             <p className="text-2xl font-mono font-bold text-mahogany">{order.total} AED</p>
                             <div className="mt-4 space-y-1">
                                {order.items.map((item, i) => (
                                   <p key={i} className="text-[8px] font-bold uppercase tracking-tighter text-gray-400">
                                      {item.quantity}x MB {item.name} ({item.selectedVariant.size})
                                   </p>
                                ))}
                             </div>
                          </div>
                       </div>
                    </div>
                  </div>
                ))}

                {renderPaginationControls(
                  currentOrdersPage,
                  totalOrderPages,
                  filteredOrders.length,
                  ordersPerPage,
                  setOrdersPage,
                  setOrdersPerPage,
                  [5, 10, 25, 50]
                )}
              </div>
            ) : (
              <div className="py-32 text-center bg-white rounded-[3rem] border border-dashed border-gray-200">
                 <ShoppingBag size={48} className="mx-auto text-gray-200 mb-6" />
                 <p className="text-gray-400 font-bold uppercase tracking-widest">No orders match your search criteria.</p>
                 {orderSearch && (
                   <button 
                     onClick={() => { setOrderSearch(''); setOrderStatusFilter('all'); }}
                     className="mt-4 text-xs font-bold text-mahogany underline"
                   >
                     Clear Order Filters
                   </button>
                 )}
              </div>
            )}
          </motion.div>
        ) : activeTab === 'newsletter' ? (
          <motion.div 
            key="newsletter"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-8 border-b border-gray-50 flex flex-col md:flex-row justify-between md:items-center gap-4 bg-cream/30">
                <div>
                  <h3 className="text-xl font-serif font-bold text-mahogany uppercase tracking-widest mb-1">The Inner Circle</h3>
                  <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest font-mono">{subscriptions.length} Subscribed Connoisseurs</p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="relative min-w-[240px]">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search email..."
                      value={newsletterSearch}
                      onChange={(e) => {
                        setNewsletterSearch(e.target.value);
                        setNewsletterPage(1);
                      }}
                      className="w-full pl-9 pr-8 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium text-mahogany focus:outline-none focus:ring-1 focus:ring-mahogany"
                    />
                    {newsletterSearch && (
                      <button 
                        onClick={() => { setNewsletterSearch(''); setNewsletterPage(1); }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                  <button 
                    onClick={fetchNewsletter}
                    className="p-3 bg-mahogany text-cream rounded-xl hover:bg-black transition-all"
                  >
                    <RefreshCw size={18} className={isLoadingNewsletter ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-50">
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-mahogany/40">Email Address</th>
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-mahogany/40">Subscribed On</th>
                      <th className="px-8 py-4 text-[10px] font-bold uppercase tracking-widest text-mahogany/40 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingNewsletter ? (
                      <tr>
                        <td colSpan={3} className="px-8 py-12 text-center">
                          <Loader2 className="animate-spin mx-auto text-mahogany/20" size={32} />
                        </td>
                      </tr>
                    ) : paginatedSubscriptions.length > 0 ? (
                      paginatedSubscriptions.map((sub, i) => (
                        <tr key={i} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-mahogany/5 flex items-center justify-center text-mahogany">
                                <Mail size={14} />
                              </div>
                              <span className="text-sm font-medium text-gray-800">{sub.email}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <span className="text-xs text-gray-500 flex items-center gap-2">
                              <Clock size={12} />
                              {sub.subscribedAt ? format(sub.subscribedAt.toDate(), 'MMM d, yyyy h:mm a') : 'Recently'}
                            </span>
                          </td>
                          <td className="px-8 py-6 text-right">
                            <span className="px-3 py-1 bg-green-50 text-green-600 text-[10px] font-bold uppercase tracking-widest rounded-full border border-green-100">
                              Active
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="px-8 py-24 text-center text-gray-400 font-bold uppercase tracking-widest text-xs">
                          {newsletterSearch ? 'No subscribers match your search.' : 'Your inner circle is waiting to be filled.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {renderPaginationControls(
                currentNewsletterPage,
                totalNewsletterPages,
                filteredSubscriptions.length,
                newsletterPerPage,
                setNewsletterPage,
                setNewsletterPerPage,
                [10, 25, 50]
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="suppliers"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <SupplierWorkflow />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-cream w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-[2.5rem] shadow-2xl"
            >
              <div className="flex items-center justify-between px-8 py-6 border-b border-gray-100">
                <h2 className="text-2xl font-serif font-bold text-mahogany uppercase tracking-widest">
                  {editingProduct ? 'Edit Fragrance' : 'New Fragrance'}
                </h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-mahogany/5 rounded-xl transition-colors">
                  <X size={24} className="text-mahogany" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Left Column: Core Details */}
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-mahogany/50 mb-2 flex items-center gap-2">
                        <Info size={12} /> Fragrance Name
                      </label>
                      <input 
                        required
                        type="text" 
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full bg-mahogany/5 border-none rounded-xl p-4 focus:ring-2 focus:ring-mahogany/20 text-mahogany"
                        placeholder="e.g. Desert Oud"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-mahogany/50 mb-2 flex items-center gap-2">
                        <Tag size={12} /> Category
                      </label>
                      <select 
                        value={formData.category}
                        onChange={(e) => setFormData({...formData, category: e.target.value})}
                        className="w-full bg-mahogany/5 border-none rounded-xl p-4 focus:ring-2 focus:ring-mahogany/20 text-mahogany"
                      >
                        <option value="Signature">Signature</option>
                        <option value="Limited Edition">Limited Edition</option>
                        <option value="Best Sellers">Best Sellers</option>
                        <option value="Essentials">Essentials</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-mahogany/50 mb-2">Gender</label>
                        <select 
                          value={formData.gender}
                          onChange={(e) => setFormData({...formData, gender: e.target.value as any})}
                          className="w-full bg-mahogany/5 border-none rounded-xl p-4 focus:ring-2 focus:ring-mahogany/20 text-mahogany"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Unisex">Unisex</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-mahogany/10">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-mahogany/50">Pricing Structure</label>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">EDP 50ml</label>
                          <input type="number" value={formData.edp_50ml} onChange={(e) => setFormData({...formData, edp_50ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">EDP 100ml</label>
                          <input type="number" value={formData.edp_100ml} onChange={(e) => setFormData({...formData, edp_100ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Parfum 50ml</label>
                          <input type="number" value={formData.parfum_50ml} onChange={(e) => setFormData({...formData, parfum_50ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Parfum 100ml</label>
                          <input type="number" value={formData.parfum_100ml} onChange={(e) => setFormData({...formData, parfum_100ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Oil 3ml</label>
                          <input type="number" value={formData.oil_3ml} onChange={(e) => setFormData({...formData, oil_3ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Oil 6ml</label>
                          <input type="number" value={formData.oil_6ml} onChange={(e) => setFormData({...formData, oil_6ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Oil 12ml</label>
                          <input type="number" value={formData.oil_12ml} onChange={(e) => setFormData({...formData, oil_12ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Oil 50ml</label>
                          <input type="number" value={formData.oil_50ml} onChange={(e) => setFormData({...formData, oil_50ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Oil 100ml</label>
                          <input type="number" value={formData.oil_100ml} onChange={(e) => setFormData({...formData, oil_100ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Oil 250ml</label>
                          <input type="number" value={formData.oil_250ml} onChange={(e) => setFormData({...formData, oil_250ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Oil 500ml</label>
                          <input type="number" value={formData.oil_500ml} onChange={(e) => setFormData({...formData, oil_500ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Oil 1000ml</label>
                          <input type="number" value={formData.oil_1000ml} onChange={(e) => setFormData({...formData, oil_1000ml: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Molecule 50g</label>
                          <input type="number" value={formData.molecule_50g} onChange={(e) => setFormData({...formData, molecule_50g: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Molecule 100g</label>
                          <input type="number" value={formData.molecule_100g} onChange={(e) => setFormData({...formData, molecule_100g: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Molecule 250g</label>
                          <input type="number" value={formData.molecule_250g} onChange={(e) => setFormData({...formData, molecule_250g: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Molecule 500g</label>
                          <input type="number" value={formData.molecule_500g} onChange={(e) => setFormData({...formData, molecule_500g: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[8px] font-bold uppercase text-mahogany/40">Molecule 1000g</label>
                          <input type="number" value={formData.molecule_1000g} onChange={(e) => setFormData({...formData, molecule_1000g: Number(e.target.value)})} className="w-full bg-mahogany/5 rounded-lg p-2 text-xs" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Descriptions & Notes */}
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-mahogany/50 mb-2">Description</label>
                      <textarea 
                        required
                        rows={4}
                        value={formData.description}
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                        className="w-full bg-mahogany/5 border-none rounded-xl p-4 focus:ring-2 focus:ring-mahogany/20 text-mahogany resize-none"
                        placeholder="Tell the story of this scent..."
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-mahogany/10">
                      <div className="flex items-center gap-3 bg-mahogany/5 p-4 rounded-xl cursor-pointer hover:bg-mahogany/10 transition-colors" onClick={() => setFormData({...formData, isNewArrival: !formData.isNewArrival})}>
                        <div className={`w-4 h-4 border-2 border-mahogany/30 flex items-center justify-center transition-colors ${formData.isNewArrival ? 'bg-mahogany border-mahogany' : ''}`}>
                          {formData.isNewArrival && <div className="w-1.5 h-1.5 bg-white" />}
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-mahogany">New Arrival</span>
                      </div>
                      <div className="flex items-center gap-3 bg-mahogany/5 p-4 rounded-xl cursor-pointer hover:bg-mahogany/10 transition-colors" onClick={() => setFormData({...formData, isBestSeller: !formData.isBestSeller})}>
                        <div className={`w-4 h-4 border-2 border-mahogany/30 flex items-center justify-center transition-colors ${formData.isBestSeller ? 'bg-[#B49960] border-[#B49960]' : ''}`}>
                          {formData.isBestSeller && <div className="w-1.5 h-1.5 bg-white" />}
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-mahogany">Best Seller</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-mahogany/50 mb-2 flex items-center gap-2">
                        <UserIcon size={12} /> Inspired By (Optional)
                      </label>
                      <input 
                        type="text" 
                        value={formData.inspiredBy}
                        onChange={(e) => setFormData({...formData, inspiredBy: e.target.value})}
                        className="w-full bg-mahogany/5 border-none rounded-xl p-4 focus:ring-2 focus:ring-mahogany/20 text-mahogany"
                        placeholder="e.g. Creed Aventus"
                      />
                    </div>

                    <div className="space-y-4">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-mahogany/50 flex items-center gap-2">
                        <List size={12} /> Olfactory Notes (Comma Separated)
                      </label>
                      <div className="grid gap-3">
                        <input 
                          type="text" 
                          placeholder="Top Notes (e.g. Bergamot, Apple)"
                          value={(formData.notes.top || []).join(', ')}
                          onChange={(e) => setFormData({
                            ...formData, 
                            notes: { ...formData.notes, top: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }
                          })}
                          className="w-full bg-mahogany/5 border-none rounded-xl p-3 text-xs text-mahogany"
                        />
                        <input 
                          type="text" 
                          placeholder="Middle Notes (e.g. Rose, Jasmine)"
                          value={(formData.notes.middle || []).join(', ')}
                          onChange={(e) => setFormData({
                            ...formData, 
                            notes: { ...formData.notes, middle: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }
                          })}
                          className="w-full bg-mahogany/5 border-none rounded-xl p-3 text-xs text-mahogany"
                        />
                        <input 
                          type="text" 
                          placeholder="Base Notes (e.g. Musk, Amber)"
                          value={(formData.notes.base || []).join(', ')}
                          onChange={(e) => setFormData({
                            ...formData, 
                            notes: { ...formData.notes, base: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }
                          })}
                          className="w-full bg-mahogany/5 border-none rounded-xl p-3 text-xs text-mahogany"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-12 flex justify-end gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-8 py-4 rounded-xl font-bold uppercase tracking-widest text-mahogany hover:bg-mahogany/5 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isLoading}
                    className="flex items-center gap-2 bg-mahogany text-cream px-12 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-black transition-all shadow-xl shadow-mahogany/20 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <div className="w-5 h-5 border-2 border-cream/30 border-t-cream rounded-full animate-spin" />
                    ) : (
                      <Save size={20} />
                    )}
                    <span>{editingProduct ? 'Update Fragrance' : 'Create Fragrance'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isBulkModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsBulkModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-cream w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-[2.5rem] shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between px-8 py-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  {bulkMode === 'excel' ? <FileSpreadsheet size={24} className="text-mahogany" /> : <Code size={24} className="text-mahogany" />}
                  <h2 className="text-2xl font-serif font-bold text-mahogany uppercase tracking-widest">
                    Bulk Import {bulkMode === 'excel' ? '(Excel)' : '(JSON)'}
                  </h2>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex bg-mahogany/5 p-1 rounded-xl">
                    <button 
                      onClick={() => setBulkMode('excel')}
                      className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${bulkMode === 'excel' ? 'bg-mahogany text-cream shadow-md' : 'text-mahogany/40 hover:text-mahogany'}`}
                    >
                      Excel
                    </button>
                    <button 
                      onClick={() => setBulkMode('json')}
                      className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${bulkMode === 'json' ? 'bg-mahogany text-cream shadow-md' : 'text-mahogany/40 hover:text-mahogany'}`}
                    >
                      JSON
                    </button>
                  </div>
                  <button onClick={() => setIsBulkModalOpen(false)} className="p-2 hover:bg-mahogany/5 rounded-xl transition-colors">
                    <X size={24} className="text-mahogany" />
                  </button>
                </div>
              </div>

              <div className="p-8 overflow-y-auto flex-grow">
                {bulkMode === 'excel' ? (
                  <div className="space-y-6">
                    <p className="text-sm text-gray-500 font-medium">
                      Upload an Excel file (.xlsx or .xls) with columns: 
                      <span className="block mt-2 font-mono text-mahogany/70 text-[10px] break-words">
                        Name, Description, Cost, Category, Gender, Inspired By, Top Notes, Middle Notes, Base Notes, Sellng Price, 6ML, 12ML, 50ML, 100ML, 500ML, 1000ML, EDP 50, PARFUM 50, EDP 100, PARFUM 100, 250 ML
                      </span>
                    </p>

                    <div 
                      onClick={() => !isLoading && fileInputRef.current?.click()}
                      className={`border-2 border-dashed border-mahogany/20 rounded-[2rem] p-12 flex flex-col items-center justify-center gap-4 transition-all cursor-pointer group ${isLoading ? 'bg-mahogany/5 opacity-50 cursor-wait' : 'bg-mahogany/5 hover:bg-mahogany/10'}`}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef}
                        accept=".xlsx, .xls"
                        onChange={handleExcelFile}
                        className="hidden"
                      />
                      <div className="w-16 h-16 bg-cream rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform relative">
                        {isLoading ? (
                          <div className="w-8 h-8 border-4 border-mahogany/10 border-t-mahogany rounded-full animate-spin" />
                        ) : (
                          <Upload size={32} className="text-mahogany" />
                        )}
                      </div>
                      <div className="text-center">
                        <p className="text-mahogany font-bold uppercase tracking-widest text-sm mb-1">
                          {isLoading ? 'Processing Catalog...' : 'Click to Upload Excel'}
                        </p>
                        <p className="text-xs text-mahogany/40 uppercase tracking-widest font-bold">
                          {isLoading ? 'Replacing current database' : 'Max 10MB • .xlsx .xls'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                      <p className="text-sm text-gray-500 font-medium">
                        Upload a <code className="text-mahogany font-mono">.json</code> file or paste your product data below. Supports an array or <code className="text-mahogany font-mono">{'{ "perfumes": [...] }'}</code>.
                      </p>
                      <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-mahogany/10 hover:bg-mahogany/20 text-mahogany text-xs font-bold uppercase tracking-widest transition-colors">
                        <Upload size={14} />
                        <span>Upload JSON File</span>
                        <input
                          type="file"
                          accept=".json,application/json"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setBulkError(null);
                            const reader = new FileReader();
                            reader.onload = (evt) => {
                              const content = evt.target?.result;
                              if (typeof content === 'string') {
                                setBulkJson(content);
                              }
                            };
                            reader.onerror = () => {
                              setBulkError('Failed to read JSON file');
                            };
                            reader.readAsText(file);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    <div className="relative group mb-6">
                      <div className="absolute top-4 right-4 z-10">
                        <button 
                          onClick={() => setBulkJson(exampleJson)}
                          className="text-[10px] font-bold uppercase tracking-widest bg-mahogany text-cream px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          Use Example
                        </button>
                      </div>
                      <textarea 
                        value={bulkJson}
                        onChange={(e) => setBulkJson(e.target.value)}
                        className="w-full h-80 bg-black text-green-400 font-mono text-xs p-6 rounded-2xl focus:ring-0 resize-none"
                        placeholder="[ { ... }, { ... } ]"
                      />
                    </div>
                  </>
                )}

                {bulkError && (
                  <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium mb-6 flex items-center gap-3 border border-red-100">
                    <X size={16} />
                    <span>{bulkError}</span>
                  </div>
                )}

                {pendingProducts && !isLoading && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 bg-amber-50 rounded-[2rem] border border-amber-100 mb-6"
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600">
                        <Info size={20} />
                      </div>
                      <div>
                        <p className="text-amber-900 font-bold uppercase tracking-wider text-sm">Review Your Import</p>
                        <p className="text-amber-800/60 text-xs">We found {pendingProducts.length} fragrances in your file.</p>
                      </div>
                    </div>
                    <p className="text-amber-800 text-xs mb-6 leading-relaxed">
                      This will <span className="font-bold underline">DELETE</span> all current perfumes and replace them with this new list. This action cannot be undone.
                    </p>
                    <div className="flex gap-3">
                      <button 
                        onClick={confirmBulkUpload}
                        className="flex-grow bg-amber-600 text-white py-3 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-amber-700 transition-colors shadow-lg shadow-amber-600/20"
                      >
                        Yes, Replace Catalog
                      </button>
                      <button 
                        onClick={() => setPendingProducts(null)}
                        className="px-6 bg-white text-amber-600 border border-amber-200 py-3 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-amber-100 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                )}

                <div className="flex justify-end gap-4">
                  <button 
                    onClick={() => setIsBulkModalOpen(false)}
                    className="px-8 py-4 rounded-xl font-bold uppercase tracking-widest text-mahogany hover:bg-mahogany/5 transition-colors"
                  >
                    Cancel
                  </button>
                  {bulkMode === 'json' && (
                    <button 
                      onClick={handleBulkUpload}
                      disabled={isLoading || !bulkJson.trim()}
                      className="flex items-center gap-2 bg-mahogany text-cream px-10 py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-black transition-all shadow-xl shadow-mahogany/20 disabled:opacity-50"
                    >
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-cream/30 border-t-cream rounded-full animate-spin" />
                      ) : (
                        <Upload size={20} />
                      )}
                      <span>Import Products</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
