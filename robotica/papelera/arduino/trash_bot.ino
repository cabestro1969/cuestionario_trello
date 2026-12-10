#include <Servo.h>

Servo servo;
int const trigPin = 6;
int const echoPin = 5;

void setup()
{
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  servo.attach(3);
}

void loop()
{
  int duration, distance;

  digitalWrite(trigPin, HIGH);
  delay(1);
  digitalWrite(trigPin, LOW);

  // Mide el pulso recibido en el pin echo
  duration = pulseIn(echoPin, HIGH);

  // Distancia = mitad de la duración dividida entre 29,1 (hoja de datos)
  distance = (duration / 2) / 29.1;

  // Menos de 0,5 m y mayor que 0 (0 o menos = fuera de rango)
  if (distance <= 50 && distance >= 0) {
    servo.write(50);   // abre la tapa
    delay(3000);       // espera 3 segundos
  } else {
    servo.write(160);  // cierra la tapa
  }

  delay(60);
}
