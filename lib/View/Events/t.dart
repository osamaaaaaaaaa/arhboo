// import 'package:flutter/material.dart';
// import 'package:animate_do/animate_do.dart';
// import 'package:confetti/confetti.dart';

// class ArhaboCreateEventMaster extends StatefulWidget {
//   @override
//   _ArhaboCreateEventMasterState createState() =>
//       _ArhaboCreateEventMasterState();
// }

// class _ArhaboCreateEventMasterState extends State<ArhaboCreateEventMaster> {
//   final PageController _mainController = PageController();
//   int _currentStep = 0;
//   bool _isEnvelopeOpened = false;
//   late ConfettiController _confettiController;

//   @override
//   void initState() {
//     super.initState();
//     _confettiController = ConfettiController(
//       duration: const Duration(seconds: 2),
//     );
//   }

//   @override
//   void dispose() {
//     _confettiController.dispose();
//     super.dispose();
//   }

//   void _nextStep() {
//     if (_currentStep < 2) {
//       setState(() => _currentStep++);
//       _mainController.nextPage(
//         duration: Duration(milliseconds: 500),
//         curve: Curves.easeInOutQuart,
//       );
//     } else {
//       _showSuccessAndNavigate();
//     }
//   }

//   void _showSuccessAndNavigate() {
//     _confettiController.play();
//     Future.delayed(Duration(seconds: 2), () {
//       _mainController.nextPage(
//         duration: Duration(milliseconds: 500),
//         curve: Curves.easeIn,
//       );
//       setState(() => _currentStep = 3); // صفحة الإدارة
//     });
//   }

//   @override
//   Widget build(BuildContext context) {
//     return Scaffold(
//       backgroundColor: Color(0xFF121212),
//       body: Stack(
//         children: [
//           Column(
//             children: [
//               if (_currentStep < 3) _buildHeader(),
//               Expanded(
//                 child: PageView(
//                   controller: _mainController,
//                   physics: NeverScrollableScrollPhysics(),
//                   children: [
//                     _stepBasicInfo(),
//                     _stepLocationTime(),
//                     _stepEnvelopeAnimation(),
//                     _pageManageGuests(), // الصفحة النهائية
//                   ],
//                 ),
//               ),
//               if (_currentStep < 3) _buildBottomActions(),
//             ],
//           ),
//           Align(
//             alignment: Alignment.topCenter,
//             child: ConfettiWidget(
//               confettiController: _confettiController,
//               blastDirectionality: BlastDirectionality.explosive,
//             ),
//           ),
//         ],
//       ),
//     );
//   }

//   // --- 1. واجهة اختيار المعلومات ---
//   Widget _stepBasicInfo() {
//     return Padding(
//       padding: EdgeInsets.all(25),
//       child: Column(
//         crossAxisAlignment: CrossAxisAlignment.start,
//         children: [
//           FadeInDown(
//             child: Text(
//               "وش مناسبتنا؟",
//               style: TextStyle(
//                 color: Colors.white,
//                 fontSize: 32,
//                 fontWeight: FontWeight.bold,
//               ),
//             ),
//           ),
//           SizedBox(height: 30),
//           _customField("اسم المناسبة", Icons.celebration),
//           SizedBox(height: 20),
//           _customField("وصف قصير", Icons.description_outlined),
//         ],
//       ),
//     );
//   }

//   // --- 2. واجهة الموقع ---
//   Widget _stepLocationTime() {
//     return Padding(
//       padding: EdgeInsets.all(25),
//       child: Column(
//         children: [
//           _customField("التاريخ والوقت", Icons.calendar_month),
//           SizedBox(height: 20),
//           _customField("موقع القاعة / المنزل", Icons.map),
//           SizedBox(height: 20),
//           Container(
//             height: 200,
//             decoration: BoxDecoration(
//               color: Colors.white10,
//               borderRadius: BorderRadius.circular(20),
//               border: Border.all(color: Color(0xFFD4AF37)),
//             ),
//             child: Center(
//               child: Icon(
//                 Icons.location_on,
//                 color: Color(0xFFD4AF37),
//                 size: 50,
//               ),
//             ),
//           ),
//         ],
//       ),
//     );
//   }

//   // --- 3. أنيميشن الظرف (The Magic) ---
//   Widget _stepEnvelopeAnimation() {
//     return Column(
//       mainAxisAlignment: MainAxisAlignment.center,
//       children: [
//         Text(
//           "المعاينة النهائية",
//           style: TextStyle(color: Colors.white, fontSize: 20),
//         ),
//         SizedBox(height: 50),
//         GestureDetector(
//           onTap: () => setState(() => _isEnvelopeOpened = !_isEnvelopeOpened),
//           child: Stack(
//             alignment: Alignment.bottomCenter,
//             children: [
//               // الكرت اللي بيطلع
//               AnimatedContainer(
//                 duration: Duration(milliseconds: 800),
//                 curve: Curves.easeOutBack,
//                 margin: EdgeInsets.only(bottom: _isEnvelopeOpened ? 120 : 0),
//                 width: 200,
//                 height: 280,
//                 decoration: BoxDecoration(
//                   color: Colors.white,
//                   borderRadius: BorderRadius.circular(10),
//                   image: DecorationImage(
//                     image: NetworkImage(
//                       'https://cdn.salla.sa/PjxoO/eeb1fb58-0ce5-4d32-8c2a-92896d1f0a63-500x500-eLngEbZZCCtRMnlUe4irxhr1CPusS9DvyEqeXbRg.jpg',
//                     ),
//                     fit: BoxFit.cover,
//                   ),
//                 ),
//               ),
//               // جسم الظرف
//               Container(
//                 width: 250,
//                 height: 180,
//                 decoration: BoxDecoration(
//                   color: Color(0xFF1E1E1E),
//                   borderRadius: BorderRadius.only(
//                     bottomLeft: Radius.circular(15),
//                     bottomRight: Radius.circular(15),
//                   ),
//                   border: Border.all(color: Color(0xFFD4AF37), width: 2),
//                 ),
//                 child: Center(
//                   child: Icon(Icons.mail, color: Color(0xFFD4AF37), size: 40),
//                 ),
//               ),
//             ],
//           ),
//         ),
//         SizedBox(height: 30),
//         // Text("اضغط على الظرف لفتحه", style: TextStyle(color: Colors.grey)),
//       ],
//     );
//   }

//   // --- 4. صفحة إدارة المدعوين (Final Page) ---
//   Widget _pageManageGuests() {
//     return FadeInUp(
//       child: Container(
//         padding: EdgeInsets.fromLTRB(20, 60, 20, 0),
//         child: Column(
//           children: [
//             Row(
//               mainAxisAlignment: MainAxisAlignment.spaceBetween,
//               children: [
//                 Text(
//                   "إدارة المدعوين",
//                   style: TextStyle(
//                     color: Colors.white,
//                     fontSize: 26,
//                     fontWeight: FontWeight.bold,
//                   ),
//                 ),
//                 CircleAvatar(
//                   backgroundColor: Color(0xFFD4AF37),
//                   child: Icon(Icons.add, color: Colors.black),
//                 ),
//               ],
//             ),
//             SizedBox(height: 30),
//             _guestStatsCard(),
//             Expanded(
//               child: ListView.builder(
//                 itemCount: 5,
//                 itemBuilder: (context, index) => _guestTile(index),
//               ),
//             ),
//           ],
//         ),
//       ),
//     );
//   }

//   // --- Widgets مساعدة ---
//   Widget _buildHeader() {
//     return Padding(
//       padding: EdgeInsets.only(top: 50, left: 20, right: 20),
//       child: Row(
//         children: [
//           IconButton(
//             icon: Icon(Icons.arrow_back_ios, color: Colors.white),
//             onPressed: () {},
//           ),
//           Expanded(
//             child: LinearProgressIndicator(
//               value: (_currentStep + 1) / 3,
//               backgroundColor: Colors.white10,
//               color: Color(0xFFD4AF37),
//             ),
//           ),
//         ],
//       ),
//     );
//   }

//   Widget _customField(String hint, IconData icon) {
//     return TextField(
//       style: TextStyle(color: Colors.white),
//       decoration: InputDecoration(
//         prefixIcon: Icon(icon, color: Color(0xFFD4AF37)),
//         hintText: hint,
//         hintStyle: TextStyle(color: Colors.grey),
//         filled: true,
//         fillColor: Colors.white.withOpacity(0.05),
//         border: OutlineInputBorder(
//           borderRadius: BorderRadius.circular(15),
//           borderSide: BorderSide.none,
//         ),
//       ),
//     );
//   }

//   Widget _buildBottomActions() {
//     return Container(
//       padding: EdgeInsets.all(20),
//       child: ElevatedButton(
//         style: ElevatedButton.styleFrom(
//           backgroundColor: Color(0xFFD4AF37),
//           minimumSize: Size(double.infinity, 55),
//           shape: RoundedRectangleBorder(
//             borderRadius: BorderRadius.circular(15),
//           ),
//         ),
//         onPressed: _nextStep,
//         child: Text(
//           _currentStep == 2 ? "إرسال الدعوة الآن" : "التالي",
//           style: TextStyle(
//             color: Colors.black,
//             fontWeight: FontWeight.bold,
//             fontSize: 18,
//           ),
//         ),
//       ),
//     );
//   }

//   Widget _guestStatsCard() {
//     return Container(
//       padding: EdgeInsets.all(20),
//       margin: EdgeInsets.only(bottom: 20),
//       decoration: BoxDecoration(
//         color: Color(0xFFD4AF37),
//         borderRadius: BorderRadius.circular(20),
//       ),
//       child: Row(
//         mainAxisAlignment: MainAxisAlignment.spaceAround,
//         children: [
//           _statCol("تم الإرسال", "150"),
//           _statCol("أكد الحضور", "84"),
//           _statCol("اعتذر", "12"),
//         ],
//       ),
//     );
//   }

//   Widget _statCol(String label, String val) {
//     return Column(
//       children: [
//         Text(val, style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
//         Text(label, style: TextStyle(fontSize: 12)),
//       ],
//     );
//   }

//   Widget _guestTile(int i) {
//     return Container(
//       margin: EdgeInsets.only(bottom: 10),
//       decoration: BoxDecoration(
//         color: Colors.white.withOpacity(0.05),
//         borderRadius: BorderRadius.circular(15),
//       ),
//       child: ListTile(
//         leading: CircleAvatar(
//           backgroundColor: Colors.white24,
//           child: Text("${i + 1}", style: TextStyle(color: Colors.white)),
//         ),
//         title: Text("ضيف رقم ${i + 1}", style: TextStyle(color: Colors.white)),
//         subtitle: Text(
//           "تم تأكيد الحضور",
//           style: TextStyle(color: Colors.greenAccent, fontSize: 12),
//         ),
//         trailing: Icon(Icons.more_vert, color: Colors.grey),
//       ),
//     );
//   }
// }
