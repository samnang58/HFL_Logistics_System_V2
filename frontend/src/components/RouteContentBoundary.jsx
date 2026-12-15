import React, { Suspense } from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";

class RouteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, routePath: props.routePath };
  }

  static getDerivedStateFromProps(props, state) {
    if (props.routePath !== state.routePath) {
      return { failed: false, routePath: props.routePath };
    }
    return null;
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <section role="alert" className="rounded-xl border border-slate-200 bg-white p-6 text-center">
          <p className="font-semibold text-slate-900">{this.props.errorText}</p>
          <p className="mt-2 text-sm text-slate-600">{this.props.helpText}</p>
          <button type="button" className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            onClick={() => window.location.reload()}>{this.props.reloadText}</button>
        </section>
      );
    }
    return this.props.children;
  }
}

export default function RouteContentBoundary({ children }) {
  const location = useLocation();
  const { t } = useLanguage();
  return (
    <RouteErrorBoundary routePath={location.pathname}
      errorText={t("Unable to load this page.")}
      helpText={t("Reload the page to try again.")}
      reloadText={t("Reload Page")}>
      <Suspense fallback={<div role="status" aria-live="polite" className="min-h-32 flex items-center justify-center text-sm text-slate-500">{t("Loading...")}</div>}>
        {children}
      </Suspense>
    </RouteErrorBoundary>
  );
}
