import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { Eye, EyeOff, LogIn, Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [setupRequired, setSetupRequired] = useState(false);
  const [setupInfo, setSetupInfo] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const { login, verifyMfaChallenge, startMfaSetup, confirmMfaSetup } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const result = await login(email, password);

    if (result.mfaRequired) {
      setChallengeToken(result.challengeToken);
    } else if (result.mfaSetupRequired) {
      setSetupToken(result.setupToken);
      setSetupRequired(true);
      try {
        setSetupInfo(await startMfaSetup(result.setupToken));
      } catch (error) {
        setErrorMessage(error.response?.data?.message || error.message || "MFA setup could not be started.");
      }
    } else if (result.success && result.needsMfaSetup) {
      setSetupRequired(true);
    } else if (result.success) {
      toast({
        title: "Login Successful",
        description: "Welcome back to Ayurva PRO Wellness Admin",
      });
      navigate(result.destination);
    } else {
      setErrorMessage(result.error || "Login failed");
    }

    setLoading(false);
  };

  const handleMfaChallenge = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");
    const result = await verifyMfaChallenge(challengeToken, mfaCode);
    if (result.success) navigate(result.destination);
    else setErrorMessage(result.error);
    setLoading(false);
  };

  const handleStartMfaSetup = async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      setSetupInfo(await startMfaSetup(setupToken));
    } catch (error) {
      setErrorMessage(error.response?.data?.message || error.message || "MFA setup could not be started.");
    }
    setLoading(false);
  };

  const handleConfirmMfaSetup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");
    const result = await confirmMfaSetup(mfaCode, setupToken);
    if (result.success) navigate(result.destination);
    else setErrorMessage(result.error);
    setLoading(false);
  };

  const mfaStep = Boolean(challengeToken || setupRequired);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4"></div>
          <CardTitle className="text-2xl text-center">Admin &amp; Programme Operations</CardTitle>
          <CardDescription className="text-center">
            {challengeToken
              ? "Enter the current code from your authenticator app"
              : setupRequired
                ? "Set up an authenticator before using privileged admin features"
                : "Sign in with an authorized admin, affiliate manager, or finance account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!mfaStep && <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Admin ID (email or phone)</Label>
              <Input
                id="email"
                type="text"
                autoComplete="username"
                placeholder="admin@ayurvapro.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="pr-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 hover:text-gray-800"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Logging in...
                </>
              ) : (
                <>
                  <LogIn className="mr-2 h-4 w-4" />
                  Login
                </>
              )}
            </Button>
          </form>}
          {challengeToken && <form onSubmit={handleMfaChallenge} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="mfaCode">Authenticator code</Label>
              <Input id="mfaCode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} required disabled={loading} />
            </div>
            <Button type="submit" className="w-full" disabled={loading || mfaCode.length !== 6}>
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Verifying…</> : "Verify and continue"}
            </Button>
          </form>}
          {setupRequired && <div className="space-y-4">
            {!setupInfo ? <Button type="button" className="w-full" onClick={handleStartMfaSetup} disabled={loading}>
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Preparing…</> : "Set up authenticator"}
            </Button> : <>
              <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p>Scan this QR code with your authenticator app, or enter the key manually. Keep this key private.</p>
                <div className="flex justify-center rounded-md bg-white p-3">
                  <QRCodeSVG value={setupInfo.otpauthUrl} size={192} level="M" includeMargin />
                </div>
                <a className="break-all font-medium underline" href={setupInfo.otpauthUrl}>Open authenticator setup link</a>
                <p className="break-all font-mono text-xs">{setupInfo.secret}</p>
              </div>
              <form onSubmit={handleConfirmMfaSetup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="setupCode">6-digit authenticator code</Label>
                  <Input id="setupCode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} required disabled={loading} />
                </div>
                <Button type="submit" className="w-full" disabled={loading || mfaCode.length !== 6}>
                  {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Confirming…</> : "Confirm MFA and continue"}
                </Button>
              </form>
            </>}
          </div>}
          {mfaStep && <button type="button" className="w-full text-sm text-gray-600 underline underline-offset-4" onClick={() => {
            setChallengeToken("");
            setSetupToken("");
            setMfaCode("");
            setSetupRequired(false);
            setSetupInfo(null);
            setErrorMessage("");
          }}>Back to sign in</button>}
          {errorMessage && <p className="mt-4 text-sm text-red-600" role="alert">{errorMessage}</p>}
          {/* <div className="mt-4 text-center text-sm text-gray-500">
                        Demo: admin@example.com / admin123
                    </div> */}
        </CardContent>
      </Card>
    </div>
  );
}
