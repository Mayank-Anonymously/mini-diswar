// src/redux/slices/resultsSlice.js
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { fetchallapi } from '../../../utils/Apicall/fetchallresults';

const initialState = {
	data: [],
	status: 'idle',
	error: null,
	isBackgroundUpdate: false, // Track if this is a background update
};

// Async thunk to fetch data
export const fetchResults = createAsyncThunk(
	'results/fetchResults',
	async (isBackground = false, thunkAPI) => {
		try {
			const data = await fetchallapi();
			return { data, isBackground };
		} catch (err) {
			return thunkAPI.rejectWithValue(err.message || 'Fetch failed');
		}
	}
);

const resultsSlice = createSlice({
	name: 'results',
	initialState,
	reducers: {},
	extraReducers: (builder) => {
		builder
			.addCase(fetchResults.pending, (state, action) => {
				// Only show loading if it's not a background update
				if (!action.meta.arg) {
					state.status = 'loading';
				}
				state.isBackgroundUpdate = action.meta.arg || false;
			})
			.addCase(fetchResults.fulfilled, (state, action) => {
				state.status = 'succeeded';
				state.data = action.payload.data;
				state.isBackgroundUpdate = false;
			})
			.addCase(fetchResults.rejected, (state, action) => {
				// Only show error if it's not a background update
				if (!state.isBackgroundUpdate) {
					state.status = 'failed';
					state.error = action.error.message;
				}
				state.isBackgroundUpdate = false;
			});
	},
});

export default resultsSlice.reducer;
