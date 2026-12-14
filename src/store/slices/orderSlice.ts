import { Order, OrderStatus, StockTransaction } from '../../types';
import { apiService } from '../../services/apiService';
import type { AppSlice } from '../types';

export interface OrderSlice {
  orders: Order[];
  transactions: StockTransaction[];
  activeCheckoutOrder: Order | null;
  justPaidOrder: Order | null;

  setActiveCheckoutOrder: (order: Order | null) => void;
  setJustPaidOrder: (order: Order | null) => void;

  addOrder: (order: Omit<Order, 'id' | 'createdAt'>) => Promise<Order>;
  submitCheckout: (
    customerName: string,
    customerEmail: string,
    paymentMethod: string,
    paymentDetails: Record<string, unknown>
  ) => Promise<Order>;
  confirmOrderPayment: (orderId: string, receiptBase64: string) => Promise<Order>;
  updateOrderStatus: (
    id: string,
    status: OrderStatus,
    courierName?: string,
    trackingNumber?: string,
    paymentReceipt?: string
  ) => Promise<void>;
  addTransaction: (tx: Omit<StockTransaction, 'id' | 'createdAt'>) => Promise<void>;
  receiveOrderUpdate: (order: Order) => void;
}

export const createOrderSlice: AppSlice<OrderSlice> = (set, get) => ({
  orders: [],
  transactions: [],
  activeCheckoutOrder: null,
  justPaidOrder: null,

  setActiveCheckoutOrder: (activeCheckoutOrder) => set({ activeCheckoutOrder }),
  setJustPaidOrder: (justPaidOrder) => set({ justPaidOrder }),

  addOrder: async (order) => {
    const newOrder = await apiService.orders.create(order);
    const [updatedOrders, updatedPerfumes] = await Promise.all([
      apiService.orders.getAll(),
      apiService.perfumes.getAll(),
    ]);
    set({ orders: updatedOrders, perfumes: updatedPerfumes });
    return newOrder;
  },

  submitCheckout: async (customerName, customerEmail, paymentMethod, paymentDetails) => {
    const { cart } = get();
    const orderItems = cart.map((item) => {
      let itemPrice = item.perfume.price;
      if (item.perfume.size !== item.selectedSize) {
        if (item.perfume.size === '100ml' && item.selectedSize === '50ml') {
          itemPrice = Math.round(item.perfume.price * 0.7);
        } else if (item.perfume.size === '50ml' && item.selectedSize === '100ml') {
          itemPrice = Math.round(item.perfume.price * 1.4);
        }
      }

      return {
        perfumeId: item.perfume.id,
        name: item.perfume.name,
        brand: item.perfume.brand,
        image: item.perfume.image,
        price: itemPrice,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
      };
    });

    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const createdOrder = await apiService.orders.create({
      customerName,
      customerEmail,
      items: orderItems,
      totalAmount,
      paymentMethod,
      paymentDetails,
      status: 'Pending',
    });

    const updatedPerfumes = await apiService.perfumes.getAll();
    set((state) => ({
      orders: [createdOrder, ...state.orders],
      perfumes: updatedPerfumes,
      activeCheckoutOrder: createdOrder,
      cartOpen: false,
    }));

    return createdOrder;
  },

  confirmOrderPayment: async (orderId, receiptBase64) => {
    const isCOD = receiptBase64 === 'COD_CONFIRMED';
    const targetStatus: OrderStatus = isCOD ? 'Diproses' : 'Sudah Pembayaran';
    const updatedOrder = await apiService.orders.updateStatus(
      orderId,
      targetStatus,
      undefined,
      undefined,
      isCOD ? undefined : receiptBase64
    );

    const [updatedPerfumes, updatedTxs] = await Promise.all([
      apiService.perfumes.getAll(),
      apiService.transactions.getAll(),
    ]);

    set((state) => ({
      orders: state.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
      perfumes: updatedPerfumes,
      transactions: updatedTxs,
      cart: [],
      justPaidOrder: updatedOrder,
    }));

    return updatedOrder;
  },

  updateOrderStatus: async (id, status, courierName, trackingNumber, paymentReceipt) => {
    await apiService.orders.updateStatus(
      id,
      status,
      courierName,
      trackingNumber,
      paymentReceipt
    );
    const [updatedOrders, updatedPerfumes, updatedTxs] = await Promise.all([
      apiService.orders.getAll(),
      apiService.perfumes.getAll(),
      apiService.transactions.getAll(),
    ]);
    set({
      orders: updatedOrders,
      perfumes: updatedPerfumes,
      transactions: updatedTxs,
    });
  },

  addTransaction: async (tx) => {
    await apiService.transactions.create(tx);
    const [updatedTxs, updatedPerfumes] = await Promise.all([
      apiService.transactions.getAll(),
      apiService.perfumes.getAll(),
    ]);
    set({ transactions: updatedTxs, perfumes: updatedPerfumes });
  },

  receiveOrderUpdate: (order) => {
    const { orders, activeCheckoutOrder } = get();
    const exists = orders.some((o) => o.id === order.id);
    const updatedOrders = exists
      ? orders.map((o) => (o.id === order.id ? order : o))
      : [order, ...orders];

    set({
      orders: updatedOrders,
      ...(activeCheckoutOrder && activeCheckoutOrder.id === order.id
        ? { activeCheckoutOrder: order }
        : {}),
    });
  },
});
