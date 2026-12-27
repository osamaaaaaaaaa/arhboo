// ignore_for_file: use_key_in_widget_constructors, library_private_types_in_public_api

import 'package:flutter/material.dart';
import 'package:animate_do/animate_do.dart';
import 'package:mobile_scanner/mobile_scanner.dart'; // مكتبة المسح (يجب إضافتها في pubspec.yaml)

class QRScannerPage extends StatefulWidget {
  @override
  _QRScannerPageState createState() => _QRScannerPageState();
}

class _QRScannerPageState extends State<QRScannerPage> {
  bool isScanning = true;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          // 1. كاميرا المسح
          MobileScanner(
            onDetect: (capture) {
              if (isScanning) {
                final List<Barcode> barcodes = capture.barcodes;
                for (final barcode in barcodes) {
                  setState(
                    () => isScanning = false,
                  ); // إيقاف المسح مؤقتاً عند القراءة
                  _showGuestDetails(barcode.rawValue ?? "Unknown");
                }
              }
            },
          ),

          // 2. الطبقة العلوية (Overlay) - التصميم الفخم
          _buildScannerOverlay(),

          // 3. أزرار التحكم العلوي
          Positioned(
            top: 50,
            left: 20,
            right: 20,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                CircleAvatar(
                  backgroundColor: Colors.black54,
                  child: BackButton(color: Colors.white),
                ),
                Text(
                  "تحقق من الدعوة",
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                CircleAvatar(
                  backgroundColor: Colors.black54,
                  child: IconButton(
                    icon: Icon(Icons.flash_on, color: Color(0xFFD4AF37)),
                    onPressed: () {}, // تشغيل الفلاش
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildScannerOverlay() {
    return Stack(
      children: [
        // تعتيم المنطقة خارج الإطار
        ColorFiltered(
          colorFilter: ColorFilter.mode(
            Colors.black.withOpacity(0.6),
            BlendMode.srcOut,
          ),
          child: Stack(
            children: [
              Container(
                decoration: BoxDecoration(
                  color: Colors.black,
                  backgroundBlendMode: BlendMode.dstOut,
                ),
              ),
              Align(
                alignment: Alignment.center,
                child: Container(
                  height: 250,
                  width: 250,
                  decoration: BoxDecoration(
                    color: Colors.red,
                    borderRadius: BorderRadius.circular(20),
                  ),
                ),
              ),
            ],
          ),
        ),
        // الإطار الذهبي المتحرك
        Align(
          alignment: Alignment.center,
          child: Pulse(
            infinite: true,
            child: Container(
              height: 260,
              width: 260,
              decoration: BoxDecoration(
                border: Border.all(color: Color(0xFFD4AF37), width: 3),
                borderRadius: BorderRadius.circular(25),
              ),
            ),
          ),
        ),
        // خط الليزر المتحرك
        Align(
          alignment: Alignment.center,
          child: SlideInDown(
            from: 100,
            duration: Duration(seconds: 2),
            // infinite: true,
            child: Container(
              width: 240,
              height: 2,
              decoration: BoxDecoration(
                boxShadow: [
                  BoxShadow(
                    color: Color(0xFFD4AF37),
                    blurRadius: 10,
                    spreadRadius: 2,
                  ),
                ],
                color: Color(0xFFD4AF37),
              ),
            ),
          ),
        ),
        Positioned(
          bottom: 100,
          left: 0,
          right: 0,
          child: Center(
            child: Text(
              "ضع كود الدعوة داخل الإطار",
              style: TextStyle(color: Colors.white, fontSize: 16),
            ),
          ),
        ),
      ],
    );
  }

  // نافذة تظهر عند نجاح المسح
  void _showGuestDetails(String code) {
    showModalBottomSheet(
      context: context,
      isDismissible: false,
      backgroundColor: Color(0xFF1E1E1E),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(30)),
      ),
      builder: (context) => Padding(
        padding: EdgeInsets.all(30),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ZoomIn(
              child: Icon(Icons.check_circle, color: Colors.green, size: 80),
            ),
            SizedBox(height: 20),
            Text(
              "تم التحقق بنجاح",
              style: TextStyle(
                color: Colors.white,
                fontSize: 22,
                fontWeight: FontWeight.bold,
              ),
            ),
            SizedBox(height: 10),
            Text(
              "الضيف: فهد القحطاني",
              style: TextStyle(color: Colors.grey, fontSize: 18),
            ),
            Text(
              "المرافقين: 2",
              style: TextStyle(color: Color(0xFFD4AF37), fontSize: 16),
            ),
            SizedBox(height: 30),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: Color(0xFFD4AF37),
                minimumSize: Size(double.infinity, 50),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(15),
                ),
              ),
              onPressed: () {
                Navigator.pop(context);
                setState(() => isScanning = true); // إعادة التفعيل للمسح التالي
              },
              child: Text(
                "تأكيد الدخول",
                style: TextStyle(
                  color: Colors.black,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
