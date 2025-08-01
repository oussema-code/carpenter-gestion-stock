import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { stockService } from '../services/stockService';

const StockContext = createContext();

const initialState = {
  stocks: [],
  currentStock: null,
  loading: false,
  error: null,
  lowStockItems: []
};

const stockReducer = (state, action) => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    case 'SET_STOCKS':
      return { ...state, stocks: action.payload, loading: false };
    case 'SET_CURRENT_STOCK':
      return { ...state, currentStock: action.payload, loading: false };
    case 'ADD_STOCK':
      return { 
        ...state, 
        stocks: [...state.stocks, action.payload],
        loading: false 
      };
    case 'UPDATE_STOCK':
      return {
        ...state,
        stocks: state.stocks.map(stock =>
          stock.id === action.payload.id ? action.payload : stock
        ),
        currentStock: state.currentStock?.id === action.payload.id 
          ? action.payload 
          : state.currentStock,
        loading: false
      };
    case 'DELETE_STOCK':
      return {
        ...state,
        stocks: state.stocks.filter(stock => stock.id !== action.payload),
        currentStock: state.currentStock?.id === action.payload 
          ? null 
          : state.currentStock,
        loading: false
      };
    case 'SET_LOW_STOCK_ITEMS':
      return { ...state, lowStockItems: action.payload };
    default:
      return state;
  }
};

export const StockProvider = ({ children }) => {
  const [state, dispatch] = useReducer(stockReducer, initialState);

  useEffect(() => {
    // Load initial stock data
    fetchStocks();
    fetchLowStockItems();
  }, []);

  const fetchStocks = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const stocks = await stockService.getAllStocks();
      dispatch({ type: 'SET_STOCKS', payload: stocks });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    }
  };

  const fetchStockById = async (id) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const stock = await stockService.getStockById(id);
      dispatch({ type: 'SET_CURRENT_STOCK', payload: stock });
      return stock;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    }
  };

  const createStock = async (stockData) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const newStock = await stockService.createStock(stockData);
      dispatch({ type: 'ADD_STOCK', payload: newStock });
      return newStock;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    }
  };

  const updateStock = async (id, stockData) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const updatedStock = await stockService.updateStock(id, stockData);
      dispatch({ type: 'UPDATE_STOCK', payload: updatedStock });
      return updatedStock;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    }
  };

  const deleteStock = async (id) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      await stockService.deleteStock(id);
      dispatch({ type: 'DELETE_STOCK', payload: id });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    }
  };

  const fetchLowStockItems = async () => {
    try {
      const lowStockItems = await stockService.getLowStockItems();
      dispatch({ type: 'SET_LOW_STOCK_ITEMS', payload: lowStockItems });
    } catch (error) {
      console.error('Error fetching low stock items:', error);
    }
  };

  const updateStockQuantity = async (id, quantity, type = 'add') => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const updatedStock = await stockService.updateStockQuantity(id, quantity, type);
      dispatch({ type: 'UPDATE_STOCK', payload: updatedStock });
      // Refresh low stock items after quantity update
      fetchLowStockItems();
      return updatedStock;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    }
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const value = {
    ...state,
    fetchStocks,
    fetchStockById,
    createStock,
    updateStock,
    deleteStock,
    updateStockQuantity,
    fetchLowStockItems,
    clearError
  };

  return (
    <StockContext.Provider value={value}>
      {children}
    </StockContext.Provider>
  );
};

export const useStock = () => {
  const context = useContext(StockContext);
  if (!context) {
    throw new Error('useStock must be used within a StockProvider');
  }
  return context;
};

export default StockContext;
