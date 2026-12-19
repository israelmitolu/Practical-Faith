import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getAccount,
  getSignInOptions,
  subscribeToAccount,
  type SignInOptions,
} from "@/lib/account";

export const useAccount = () =>
  useSyncExternalStore(subscribeToAccount, getAccount);

/** The ways to sign in that are switched on. Null until known, or when offline. */
export const useSignInOptions = () => {
  const [options, setOptions] = useState<SignInOptions | null>(null);

  useEffect(() => {
    let current = true;
    getSignInOptions().then(
      (found) => current && setOptions(found),
      () => {}
    );
    return () => {
      current = false;
    };
  }, []);

  return options && (options.google || options.email) ? options : null;
};
