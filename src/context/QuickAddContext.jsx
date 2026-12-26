import { createContext, useContext } from 'react';

export const QuickAddContext = createContext({ openAdd: () => {}, openEdit: () => {}, openSms: () => {} });
export const useQuickAdd = () => useContext(QuickAddContext);
