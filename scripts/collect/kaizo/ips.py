import sys
def ips(b):
    p=5;o=[]
    while b[p:p+3]!=b'EOF':
        a=int.from_bytes(b[p:p+3],'big');n=int.from_bytes(b[p+3:p+5],'big');p+=5
        if n:o.append((a,b[p:p+n]));p+=n
        else:
            n=int.from_bytes(b[p:p+2],'big');o.append((a,b[p+2:p+3]*n));p+=3
    return o
