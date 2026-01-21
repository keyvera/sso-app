import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";

import BrowserRecoveryFlow from "../kratos/recovery/BrowserRecoveryFlow";

const RecoveryPage = async () => {
  return (
    <div className="flex flex-1 flex-col size-full justify-center justify-self-center">
      <main className="h-svh w-svw">
        <div className="col-span-full grid flex-1 xl:grid-cols-2 relative min-h-full max-w-(--breakpoint-2xl) mx-auto -mt-16 pt-16">
          <div className="col-span-full grid flex-1 xl:grid-cols-2 relative min-h-full max-w-(--breakpoint-2xl) mx-auto -mt-16 pt-16">
            <div className="grid flex-col gap-12 p-6 md:mx-20 md:h-full md:grid-cols-2 md:flex-row md:items-center md:gap-24 lg:mx-40 col-span-2">
              <div className="flex flex-col max-w-[580px] flex-1">
                <span className="my-1 font-mono text-pink-500">
                  Account recovery
                </span>
                <h4 className="mt-4 mb-6 text-4xl font-semibold text-indigo-900">
                  Recover your Keyvera account
                </h4>
                <p className="text-gray-700">
                  Keyvera protects user data and enables frictionless,
                  secure access for cloud applications at any scale.
                </p>
              </div>
              <div className="flex flex-1 flex-col gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex gap-2 items-center">
                      <ShieldCheck />
                      Recover your account
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <BrowserRecoveryFlow />
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default RecoveryPage;
