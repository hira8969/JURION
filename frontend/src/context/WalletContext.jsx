import { createContext, useContext, useEffect, useState } from "react";
import { walletService } from "../services/walletService";
import { useAuth } from "./AuthContext";

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const { user } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [tariffs, setTariffs] = useState([]);

  async function refreshWallet() {
    if (!user) {
      setWallet(null);
      return;
    }
    try {
      const [summary, pkgData] = await Promise.all([
        walletService.getWallet(),
        walletService.getPackagesAndTariffs(),
      ]);
      setWallet(summary.wallet);
      setTariffs(pkgData.tariffs || []);
    } catch {
      // Keep existing state if transient error
    }
  }

  useEffect(() => {
    refreshWallet();
  }, [user]);

  function getTariffCredits(operation) {
    return tariffs.find((t) => t.operation === operation)?.credits ?? null;
  }

  return (
    <WalletContext.Provider value={{ wallet, tariffs, refreshWallet, getTariffCredits }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  return useContext(WalletContext);
}

