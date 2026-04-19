import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  balance: 1000, // Test balance
  history: [],
};

const walletSlice = createSlice({
  name: 'wallet',
  initialState,
  reducers: {
    deductBalance: (state, action) => {
      state.balance -= action.payload.amount;
      state.history.unshift({
        id: Date.now().toString(),
        type: action.payload.type,
        detail: action.payload.detail,
        date: new Date().toLocaleString(),
        status: action.payload.status || 'Pending'
      });
    },
    addBalance: (state, action) => {
      state.balance += action.payload.amount;
      state.history.unshift({
        id: Date.now().toString(),
        type: action.payload.type,
        detail: action.payload.detail,
        date: new Date().toLocaleString(),
        status: action.payload.status || `+₹${action.payload.amount}`
      });
    }
  }
});

export const { deductBalance, addBalance } = walletSlice.actions;
export default walletSlice.reducer;
