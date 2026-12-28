import SwiftUI

struct ContentView: View {
    @State private var isLoading = true
    @State private var errorMessage: String?
    @State private var reloadToken = 0

    var body: some View {
        ZStack {
            NoterWebView(
                url: AppConfig.frontendURL,
                isLoading: $isLoading,
                errorMessage: $errorMessage,
                reloadToken: reloadToken
            )
            .ignoresSafeArea()

            loadingOverlay
            errorOverlay
        }
    }

    @ViewBuilder
    private var loadingOverlay: some View {
        if isLoading && errorMessage == nil {
            ProgressView()
                .controlSize(.large)
        }
    }

    @ViewBuilder
    private var errorOverlay: some View {
        if errorMessage != nil {
            VStack(spacing: 16) {
                Text("noter")
                    .font(.largeTitle.weight(.semibold))
                Text(errorMessage ?? "")
                    .multilineTextAlignment(.center)
                    .foregroundStyle(.secondary)
                Text(AppConfig.frontendURL.absoluteString)
                    .font(.footnote.monospaced())
                    .foregroundStyle(.secondary)
                Button("Reintentar") {
                    errorMessage = nil
                    isLoading = true
                    reloadToken += 1
                }
                .buttonStyle(.borderedProminent)
            }
            .padding(24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color(.systemBackground))
        }
    }
}

#Preview {
    ContentView()
}
