package medicore;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Java billing microservice for the MediCore local demo. */
public class OperationsService {
    private static double number(String json, String key) {
        Pattern pattern = Pattern.compile("\\\"" + Pattern.quote(key) + "\\\"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)");
        Matcher matcher = pattern.matcher(json);
        return matcher.find() ? Double.parseDouble(matcher.group(1)) : 0.0;
    }
    private static void send(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 5002), 0);
        server.createContext("/health", exchange -> send(exchange, 200, "{\"service\":\"java-operations\",\"status\":\"online\"}"));
        server.createContext("/calculate-invoice", exchange -> {
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                send(exchange, 405, "{\"error\":\"POST required\"}"); return;
            }
            try {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                double consultation = Math.max(0, number(body, "consultation"));
                double lab = Math.max(0, number(body, "lab"));
                double medicines = Math.max(0, number(body, "medicines"));
                double discountPercent = Math.min(100, Math.max(0, number(body, "discountPercent")));
                double taxPercent = Math.min(30, Math.max(0, number(body, "taxPercent")));
                double subtotal = consultation + lab + medicines;
                double discount = subtotal * discountPercent / 100.0;
                double taxable = subtotal - discount;
                double tax = taxable * taxPercent / 100.0;
                double total = taxable + tax;
                String response = String.format(java.util.Locale.US,
                    "{\"consultation\":%.2f,\"lab\":%.2f,\"medicines\":%.2f,\"subtotal\":%.2f,\"discount\":%.2f,\"tax\":%.2f,\"total\":%.2f}",
                    consultation, lab, medicines, subtotal, discount, tax, total);
                send(exchange, 200, response);
            } catch (Exception ex) {
                send(exchange, 400, "{\"error\":\"Could not calculate invoice\"}");
            }
        });
        server.setExecutor(null);
        server.start();
        System.out.println("Java operations service running at http://127.0.0.1:5002");
    }
}
